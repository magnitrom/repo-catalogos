import { Injectable } from '@nestjs/common';
import { Patterns } from '../../common/constants';
import { offsetOf, type Page } from '../../common/domain/page';
import {
  ImportOutcome,
  ImportRowSortField,
  ImportRowsFilter,
  ImportSortField,
  ImportStatus,
  PrismaErrorCode,
  SortOrder,
  type ImportReason,
  type ImportSource,
  type PersistenceStatus,
} from '../../common/enums';
import { isPrismaError } from '../../common/infrastructure/prisma-errors';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import { escapeLikeSql } from '../../common/infrastructure/sql-like';
import { Prisma } from '../../generated/prisma/client';
import type {
  ImportCard,
  ImportDetail,
  ImportListQuery,
  ImportRegistry,
  ImportRowsQuery,
  NewImport,
} from '../application/import-registry.port';
import type { ReportRow } from '../application/load-report.port';
import type { ColumnNames } from '../domain/column-mapping';
import type { ImportFinding } from '../domain/import-finding';
import { ImportInProgressError } from '../domain/imports.errors';

type ImportBatchRecord = Prisma.ImportBatchGetPayload<object>;
type ImportBatchRowRecord = Prisma.ImportBatchRowGetPayload<object>;

const zeroOutcomes = (): Record<ImportOutcome, number> =>
  Object.fromEntries(Object.values(ImportOutcome).map((o) => [o, 0])) as Record<
    ImportOutcome,
    number
  >;

function toCard(r: ImportBatchRecord): ImportCard {
  return {
    id: r.id,
    fileName: r.fileName,
    fileSize: r.fileSize,
    source: r.source as ImportSource,
    uploadedBy: r.uploadedBy,
    startedAt: r.startedAt,
    finishedAt: r.finishedAt,
    status: r.status as ImportStatus,
    totalRows: r.totalRows,
    outcomes: r.outcomes as Record<ImportOutcome, number>,
    products: r.products as ImportCard['products'],
    failure: r.failure,
  };
}

function toDetail(r: ImportBatchRecord): ImportDetail {
  return {
    ...toCard(r),
    categories: r.categories,
    subCategories: r.subCategories,
    usersInserted: r.usersInserted as string[],
    rejectedByReason: r.rejectedByReason as Partial<Record<ImportReason, number>>,
    mapping: r.mapping as ColumnNames,
    headers: r.headers as string[],
  };
}

function toReportRow(r: ImportBatchRowRecord): ReportRow {
  return {
    line: r.line,
    sourceId: r.sourceId,
    outcome: r.outcome as ImportOutcome,
    reasons: r.reasons as unknown as ImportFinding[],
    original: r.original as string[],
    normalized: r.normalized as ReportRow['normalized'],
    persistence: r.persistence as PersistenceStatus | null,
  };
}

/** Sentido y lugar de los `null`, como en productos. */
const DIRECTION: Readonly<Record<SortOrder, Prisma.Sql>> = {
  [SortOrder.Asc]: Prisma.sql`ASC NULLS LAST`,
  [SortOrder.Desc]: Prisma.sql`DESC NULLS FIRST`,
};

/** Columna SQL de cada campo ordenable: el texto del cliente solo elige una clave de esta tabla. */
const IMPORT_SORT: Readonly<Record<ImportSortField, Prisma.Sql>> = {
  [ImportSortField.StartedAt]: Prisma.sql`started_at`,
  [ImportSortField.FileName]: Prisma.sql`file_name COLLATE "es-x-icu"`,
  [ImportSortField.UploadedBy]: Prisma.sql`uploaded_by COLLATE "es-x-icu"`,
  [ImportSortField.TotalRows]: Prisma.sql`total_rows`,
  [ImportSortField.Rejected]: Prisma.sql`(outcomes ->> ${ImportOutcome.Rejected})::int`,
};

const ROW_SORT: Readonly<Record<ImportRowSortField, Prisma.Sql>> = {
  [ImportRowSortField.Line]: Prisma.sql`line`,
  [ImportRowSortField.SourceId]: Prisma.sql`source_id COLLATE "es-x-icu"`,
  [ImportRowSortField.Outcome]: Prisma.sql`severity`,
};

/** `lower(unaccent(columna)) LIKE '%texto%'` con los comodines del texto escapados. */
function contains(column: Prisma.Sql, text: string): Prisma.Sql {
  const pattern = escapeLikeSql(Prisma.sql`lower(unaccent(${text}))`);
  return Prisma.sql`lower(unaccent(${column})) LIKE ('%' || ${pattern} || '%') ESCAPE '\\'`;
}

/** Nombre de archivo o usuario; un número (con `#` opcional) también busca la carga por id. */
function importsWhere(q: string | undefined): Prisma.Sql {
  if (!q) return Prisma.empty;
  const conditions = [contains(Prisma.sql`file_name`, q), contains(Prisma.sql`uploaded_by`, q)];
  const digits = q.startsWith('#') ? q.slice(1) : q;
  if (Patterns.NumericId.test(digits) && Number(digits) <= Number.MAX_SAFE_INTEGER) {
    conditions.push(Prisma.sql`id::text = ${String(Number(digits))}`);
  }
  return Prisma.sql`WHERE (${Prisma.join(conditions, ' OR ')})`;
}

function rowsWhere(id: number, { filter, q }: ImportRowsQuery): Prisma.Sql {
  const conditions = [Prisma.sql`import_id = ${id}`];
  if (filter === ImportRowsFilter.Issues) {
    conditions.push(Prisma.sql`outcome <> ${ImportOutcome.Accepted}`);
  } else if (filter !== ImportRowsFilter.All) {
    conditions.push(Prisma.sql`outcome = ${filter}`);
  }
  if (q) {
    conditions.push(
      Prisma.sql`(${contains(Prisma.sql`source_id`, q)} OR ${contains(Prisma.sql`original::text`, q)})`,
    );
  }
  return Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;
}

/** Histórico de cargas sobre `imports` e `import_rows` (diseño 015, 4.1 y 4.6). */
@Injectable()
export class PrismaImportRegistry implements ImportRegistry {
  constructor(private readonly prisma: PrismaService) {}

  /** `uq_imports_processing` decide si ya hay otra en proceso, sin carreras. */
  async start(data: NewImport): Promise<ImportCard> {
    try {
      const created = await this.prisma.importBatch.create({
        data: {
          ...data,
          status: ImportStatus.Processing,
          outcomes: zeroOutcomes(),
          products: { valid: 0, inserted: 0, existing: 0 },
        },
      });
      return toCard(created);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueViolation)) throw new ImportInProgressError();
      throw error;
    }
  }

  async fail(id: number, failure: string, finishedAt: Date): Promise<void> {
    await this.prisma.importBatch.updateMany({
      where: { id, status: ImportStatus.Processing },
      data: { status: ImportStatus.Failed, failure, finishedAt },
    });
  }

  async failInterrupted(failure: string, finishedAt: Date): Promise<number> {
    const { count } = await this.prisma.importBatch.updateMany({
      where: { status: ImportStatus.Processing },
      data: { status: ImportStatus.Failed, failure, finishedAt },
    });
    return count;
  }

  async list({ q, page }: ImportListQuery): Promise<Page<ImportCard>> {
    const where = importsWhere(q);
    const direction = DIRECTION[page.order];
    const [[counted], ids] = await Promise.all([
      this.prisma.$queryRaw<[{ total: bigint }]>`SELECT count(*) AS total FROM imports ${where}`,
      this.prisma.$queryRaw<{ id: number }[]>`
        SELECT id FROM imports ${where}
        ORDER BY ${IMPORT_SORT[page.sort]} ${direction}, id ${direction}
        LIMIT ${page.pageSize} OFFSET ${offsetOf(page)}`,
    ]);
    const found = await this.prisma.importBatch.findMany({
      where: { id: { in: ids.map((r) => r.id) } },
    });
    const byId = new Map(found.map((r) => [r.id, r]));
    return {
      items: ids.flatMap(({ id }) => {
        const r = byId.get(id);
        return r ? [toCard(r)] : [];
      }),
      total: Number(counted.total),
      page: page.page,
      pageSize: page.pageSize,
    };
  }

  async find(id: number): Promise<ImportDetail | null> {
    const found = await this.prisma.importBatch.findUnique({ where: { id } });
    return found && toDetail(found);
  }

  async statusOf(id: number): Promise<{ status: ImportStatus; totalRows: number } | null> {
    const found = await this.prisma.importBatch.findUnique({
      where: { id },
      select: { status: true, totalRows: true },
    });
    return found && { status: found.status as ImportStatus, totalRows: found.totalRows };
  }

  async rows(id: number, query: ImportRowsQuery): Promise<Page<ReportRow>> {
    const where = rowsWhere(id, query);
    const { page } = query;
    const direction = DIRECTION[page.order];
    const [[counted], items] = await Promise.all([
      this.prisma.$queryRaw<
        [{ total: bigint }]
      >`SELECT count(*) AS total FROM import_rows ${where}`,
      this.prisma.$queryRaw<ImportBatchRowRecord[]>`
        SELECT line, source_id AS "sourceId", outcome, reasons, original, normalized, persistence
        FROM import_rows ${where}
        ORDER BY ${ROW_SORT[page.sort]} ${direction}, line ${direction}
        LIMIT ${page.pageSize} OFFSET ${offsetOf(page)}`,
    ]);
    return {
      items: items.map(toReportRow),
      total: Number(counted.total),
      page: page.page,
      pageSize: page.pageSize,
    };
  }

  async allRows(id: number): Promise<ReportRow[]> {
    const rows = await this.prisma.importBatchRow.findMany({
      where: { importId: id },
      orderBy: { line: SortOrder.Asc },
    });
    return rows.map(toReportRow);
  }
}
