import type { Page } from '../../common/domain/page';
import { toIsoUtc } from '../../common/domain/iso-date';
import { ImportStatus } from '../../common/enums';
import type { ColumnNames } from '../domain/column-mapping';
import { ImportNotFinishedError, ImportNotFoundError } from '../domain/imports.errors';
import type { ImportProgressTracker } from './import-progress';
import type {
  ImportCard,
  ImportDetail,
  ImportListQuery,
  ImportRegistry,
  ImportRowsQuery,
} from './import-registry.port';
import type { LoadReportData, ReportRow } from './load-report.port';

export interface ImportProgressView {
  status: ImportStatus;
  processedRows: number;
  totalRows: number;
}

/** El reporte de la consola más el archivo y el mapeo usados. */
export interface ImportReportView extends LoadReportData {
  fileName: string;
  mapping: ColumnNames;
}

/** Lecturas del histórico de cargas (diseño 015, 4.6). */
export class ImportQueries {
  constructor(
    private readonly registry: ImportRegistry,
    private readonly progressTracker: ImportProgressTracker,
  ) {}

  list(query: ImportListQuery): Promise<Page<ImportCard>> {
    return this.registry.list(query);
  }

  async get(id: number): Promise<ImportDetail> {
    const found = await this.registry.find(id);
    if (!found) throw new ImportNotFoundError();
    return found;
  }

  /** Mientras procesa sale de memoria; terminada, de la base sin armar el resumen. */
  async progress(id: number): Promise<ImportProgressView> {
    const live = this.progressTracker.get(id);
    if (live) return { status: ImportStatus.Processing, ...live };
    const found = await this.registry.statusOf(id);
    if (!found) throw new ImportNotFoundError();
    const done = found.status === ImportStatus.Completed;
    return { ...found, processedRows: done ? found.totalRows : 0 };
  }

  async rows(id: number, query: ImportRowsQuery): Promise<Page<ReportRow>> {
    if (!(await this.registry.statusOf(id))) throw new ImportNotFoundError();
    return this.registry.rows(id, query);
  }

  async report(id: number): Promise<ImportReportView> {
    const detail = await this.get(id);
    if (detail.status === ImportStatus.Processing) throw new ImportNotFinishedError();
    return {
      generatedAt: toIsoUtc(detail.finishedAt ?? detail.startedAt),
      fileName: detail.fileName,
      mapping: detail.mapping,
      summary: {
        totalRows: detail.totalRows,
        outcomes: detail.outcomes,
        categories: detail.categories,
        subCategories: detail.subCategories,
        products: detail.products,
        usersInserted: detail.usersInserted,
        rejectedByReason: detail.rejectedByReason,
      },
      rows: await this.registry.allRows(id),
    };
  }
}
