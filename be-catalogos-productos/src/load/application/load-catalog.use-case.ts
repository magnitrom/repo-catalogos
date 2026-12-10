import type { Clock } from '../../common/application/clock.port';
import { toIsoUtc } from '../../common/domain/iso-date';
import type { PasswordHasher } from '../../auth/application/password-hasher.port';
import { PERMISSION_DESCRIPTIONS, ROLE_DEFINITIONS, type Permission } from '../../auth/domain/rbac';
import {
  evaluateRow,
  ImportOutcome,
  type CatalogRow,
  type RowEvaluation,
} from '../domain/import-policy';
import type { CatalogSource } from './catalog-source.port';
import type { LoadRepository } from './load-repository.port';
import type { LoadReport, LoadSummary, ReportRow } from './load-report.port';
import { SEED_USERS } from './seed-users';

/**
 * Carga inicial del catálogo (HU-01, ADR-012, ADR-016, ADR-017). Evalúa cada fila con la política
 * de importación, resuelve duplicados entre filas, persiste en una transacción y deja un reporte.
 */
export class LoadCatalog {
  constructor(
    private readonly source: CatalogSource,
    private readonly repository: LoadRepository,
    private readonly report: LoadReport,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<LoadSummary> {
    const rows = await this.source.read();
    const evaluations = this.resolveDuplicates(rows.map(evaluateRow));
    const valid = evaluations.flatMap((e) => (e.row ? [e.row] : []));

    const categories = [...new Set(valid.map((r) => r.categoryCode))].sort();
    const subCategories = [...new Map(valid.map((r) => [r.subCategoryCode, r.categoryCode]))]
      .map(([code, categoryCode]) => ({ code, categoryCode }))
      .sort((a, b) => a.code.localeCompare(b.code));

    const result = await this.repository.apply({
      categories,
      subCategories,
      products: valid,
      permissions: (Object.keys(PERMISSION_DESCRIPTIONS) as Permission[]).map((code) => ({
        code,
        description: PERMISSION_DESCRIPTIONS[code],
      })),
      roles: Object.entries(ROLE_DEFINITIONS).map(([code, def]) => ({
        code,
        name: def.name,
        permissions: def.permissions,
      })),
      users: await Promise.all(
        SEED_USERS.map(async (u) => ({
          username: u.username,
          passwordHash: await this.hasher.hash(u.password),
          roleCode: u.roleCode,
        })),
      ),
    });

    const inserted = new Set(result.insertedUpcCodes);
    const summary: Omit<LoadSummary, 'reportPath'> = {
      totalRows: rows.length,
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
    };
    const reportPath = await this.report.write({
      generatedAt: toIsoUtc(this.clock.now()),
      summary,
      rows: evaluations.map((e) => toReportRow(e, inserted)),
    });
    return { ...summary, reportPath };
  }

  /**
   * Reglas 10 y 11 del diseño. Duplicado exacto o UPC ya visto → Rechazado citando la primera
   * aparición. Id de origen repetido con UPC distinto → se carga con observación.
   */
  private resolveDuplicates(evaluations: RowEvaluation[]): RowEvaluation[] {
    const exact = new Map<string, number>();
    const upcs = new Map<string, RowEvaluation>();
    const sourceIds = new Map<string, number>();

    return evaluations.map((e) => {
      const key = e.original.join('\u0001');
      const exactLine = exact.get(key);
      if (exactLine === undefined) exact.set(key, e.line);
      if (!e.row) return e;
      if (exactLine !== undefined) {
        return reject(e, `Duplicado exacto: igual a la línea ${exactLine}`);
      }
      const first = upcs.get(e.row.upcCode);
      if (first) {
        return reject(
          e,
          `UpcCode duplicado: ${e.row.upcCode} ya aparece en la línea ${first.line} (Id ${first.sourceId}); se conserva la primera aparición`,
        );
      }
      upcs.set(e.row.upcCode, e);
      const previousLine = sourceIds.get(e.sourceId);
      if (previousLine === undefined) {
        sourceIds.set(e.sourceId, e.line);
        return e;
      }
      return {
        ...e,
        outcome: ImportOutcome.AcceptedWithObservations,
        reasons: [
          `Id de origen ${e.sourceId} repetido (también en la línea ${previousLine}); se carga porque el UPC es distinto`,
          ...e.reasons,
        ],
      };
    });
  }
}

function reject(e: RowEvaluation, reason: string): RowEvaluation {
  return { ...e, outcome: ImportOutcome.Rejected, reasons: [reason, ...e.reasons], row: null };
}

function countOutcomes(evaluations: RowEvaluation[]): Record<ImportOutcome, number> {
  const counts: Record<ImportOutcome, number> = {
    [ImportOutcome.Accepted]: 0,
    [ImportOutcome.Normalized]: 0,
    [ImportOutcome.AcceptedWithObservations]: 0,
    [ImportOutcome.Rejected]: 0,
  };
  evaluations.forEach((e) => counts[e.outcome]++);
  return counts;
}

/** Agrupa por el motivo principal (el texto antes de los dos puntos o la comilla). */
function countRejections(evaluations: RowEvaluation[]): Record<string, number> {
  const counts: Record<string, number> = {};
  evaluations
    .filter((e) => e.outcome === ImportOutcome.Rejected)
    .forEach((e) => {
      const key = (e.reasons[0] ?? 'Sin motivo').split(/[:"]/)[0]!.trim();
      counts[key] = (counts[key] ?? 0) + 1;
    });
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}

function toReportRow(e: RowEvaluation, inserted: Set<string>): ReportRow {
  const row: CatalogRow | null = e.row;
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
    persistence: row ? (inserted.has(row.upcCode) ? 'inserted' : 'existing') : null,
  };
}
