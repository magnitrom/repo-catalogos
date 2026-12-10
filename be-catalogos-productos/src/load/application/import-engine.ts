import type { Clock } from '../../common/application/clock.port';
import {
  ImportLimits,
  LoadSettings,
  PERMISSION_DESCRIPTIONS,
  ROLE_DEFINITIONS,
  SEED_USERS,
} from '../../common/constants';
import { toIsoUtc } from '../../common/domain/iso-date';
import {
  ImportOutcome,
  ImportReason,
  PersistenceStatus,
  type Permission,
  Role,
} from '../../common/enums';
import type { PasswordHasher } from '../../auth/application/password-hasher.port';
import type { RowLayout } from '../domain/column-mapping';
import { finding, type ImportFinding } from '../domain/import-finding';
import { evaluateRow, type RawRow, type RowEvaluation } from '../domain/import-policy';
import type { ImportProgressTracker } from './import-progress';
import type { ImportCompletion, LoadData, LoadRepository } from './load-repository.port';
import type { ReportRow } from './load-report.port';

/** Resumen y detalle de una carga terminada. */
export type ImportRunResult = Omit<ImportCompletion, 'finishedAt'>;

/** Cede el event loop entre bloques para que la API siga atendiendo mientras se evalúa. */
const yieldToEventLoop = () => new Promise<void>((resolve) => setImmediate(resolve));

/**
 * Carga del catálogo, la misma para la consola y la web (ADR-016, ADR-017, ADR-023). Evalúa cada
 * fila con la política de importación publicando el avance, resuelve duplicados entre filas y
 * persiste productos y detalle en una transacción.
 */
export class ImportEngine {
  constructor(
    private readonly repository: LoadRepository,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
    private readonly progress: ImportProgressTracker,
  ) {}

  async run(
    importId: number,
    rows: readonly RawRow[],
    layout: RowLayout,
  ): Promise<ImportRunResult> {
    try {
      const evaluated: RowEvaluation[] = [];
      this.progress.update(importId, 0, rows.length);
      for (let start = 0; start < rows.length; start += ImportLimits.ChunkSize) {
        rows
          .slice(start, start + ImportLimits.ChunkSize)
          .forEach((row) => evaluated.push(evaluateRow(row, layout)));
        this.progress.update(importId, evaluated.length, rows.length);
        await yieldToEventLoop();
      }
      return await this.persist(importId, rows.length, resolveDuplicates(evaluated));
    } finally {
      this.progress.clear(importId);
    }
  }

  private async persist(
    importId: number,
    totalRows: number,
    evaluations: RowEvaluation[],
  ): Promise<ImportRunResult> {
    const valid = evaluations.flatMap((e) => (e.row ? [e.row] : []));
    const categories = [...new Set(valid.map((r) => r.categoryCode))].sort();
    const subCategories = [...new Map(valid.map((r) => [r.subCategoryCode, r.categoryCode]))]
      .map(([code, categoryCode]) => ({ code, categoryCode }))
      .sort((a, b) => a.code.localeCompare(b.code));
    const data: LoadData = {
      categories,
      subCategories,
      products: valid,
      permissions: (Object.keys(PERMISSION_DESCRIPTIONS) as Permission[]).map((code) => ({
        code,
        description: PERMISSION_DESCRIPTIONS[code],
      })),
      roles: (Object.keys(ROLE_DEFINITIONS) as Role[]).map((code) => ({
        code,
        name: ROLE_DEFINITIONS[code].name,
        permissions: ROLE_DEFINITIONS[code].permissions,
        grantOnEveryLoad: code === Role.Admin,
      })),
      users: await Promise.all(
        SEED_USERS.map(async (u) => ({
          username: u.username,
          passwordHash: await this.hasher.hash(u.password),
          roleCode: u.roleCode,
        })),
      ),
    };
    let completion: ImportCompletion | undefined;
    await this.repository.apply(data, {
      importId,
      complete: (result) => {
        const inserted = new Set(result.insertedUpcCodes);
        completion = {
          finishedAt: this.clock.now(),
          summary: {
            totalRows,
            outcomes: countOutcomes(evaluations),
            categories: categories.length,
            subCategories: subCategories.length,
            products: {
              valid: valid.length,
              inserted: inserted.size,
              existing: valid.length - inserted.size,
            },
            usersInserted: result.insertedUsers,
            rejectedByReason: countRejections(evaluations),
          },
          rows: evaluations.map((e) => toReportRow(e, inserted)),
        };
        return completion;
      },
    });
    const { summary, rows } = completion!;
    return { summary, rows };
  }
}

/**
 * Reglas 10 y 11 del diseño. Duplicado exacto o UPC ya visto → Rechazado citando la primera
 * aparición. Id de origen repetido con UPC distinto → se carga con observación. Un Id vacío (campo
 * sin columna) no cuenta como repetido.
 */
function resolveDuplicates(evaluations: RowEvaluation[]): RowEvaluation[] {
  const exact = new Map<string, number>();
  const upcs = new Map<string, RowEvaluation>();
  const sourceIds = new Map<string, number>();
  return evaluations.map((e) => {
    const key = e.original.join(LoadSettings.RowKeySeparator);
    const exactLine = exact.get(key);
    if (exactLine === undefined) exact.set(key, e.line);
    if (!e.row) return e;
    if (exactLine !== undefined) {
      return reject(e, finding(ImportReason.ExactDuplicate, exactLine));
    }
    const first = upcs.get(e.row.upcCode);
    if (first) {
      return reject(
        e,
        finding(ImportReason.DuplicateUpcCode, e.row.upcCode, first.line, first.sourceId),
      );
    }
    upcs.set(e.row.upcCode, e);
    if (e.sourceId === '') return e;
    const previousLine = sourceIds.get(e.sourceId);
    if (previousLine === undefined) {
      sourceIds.set(e.sourceId, e.line);
      return e;
    }
    return {
      ...e,
      outcome: ImportOutcome.AcceptedWithObservations,
      reasons: [finding(ImportReason.RepeatedSourceId, e.sourceId, previousLine), ...e.reasons],
    };
  });
}

function reject(e: RowEvaluation, reason: ImportFinding): RowEvaluation {
  return { ...e, outcome: ImportOutcome.Rejected, reasons: [reason, ...e.reasons], row: null };
}

function countOutcomes(evaluations: RowEvaluation[]): Record<ImportOutcome, number> {
  const counts = Object.fromEntries(Object.values(ImportOutcome).map((o) => [o, 0])) as Record<
    ImportOutcome,
    number
  >;
  evaluations.forEach((e) => counts[e.outcome]++);
  return counts;
}

/** Agrupa las filas rechazadas por su motivo principal (el primero). */
function countRejections(evaluations: RowEvaluation[]): Partial<Record<ImportReason, number>> {
  const counts: Partial<Record<ImportReason, number>> = {};
  evaluations
    .filter((e) => e.outcome === ImportOutcome.Rejected)
    .forEach((e) => {
      const code = e.reasons[0]!.code;
      counts[code] = (counts[code] ?? 0) + 1;
    });
  return counts;
}

function toReportRow(e: RowEvaluation, inserted: Set<string>): ReportRow {
  const row = e.row;
  return {
    line: e.line,
    sourceId: e.sourceId,
    outcome: e.outcome,
    reasons: e.reasons,
    original: e.original,
    normalized: row && {
      ...row,
      dateAdded: toIsoUtc(row.dateAdded),
      updatedDate: toIsoUtc(row.updatedDate),
    },
    persistence: row
      ? inserted.has(row.upcCode)
        ? PersistenceStatus.Inserted
        : PersistenceStatus.Existing
      : null,
  };
}
