import { ImportOutcome, ImportReason } from '@/common/enums';
import type { ImportSource, ImportStatus, PersistenceStatus } from '@/common/enums';
import { normalizeText, stripWhitespace } from '@/common/utils';
import type { TableQuery, TableRules } from '@/core/shared/domain/table-query';
import type { ColumnMapping, ImportFieldKey } from './import-field';

/** Filas por resultado. */
export type OutcomeCounts = Record<ImportOutcome, number>;

/** Orden de gravedad de menor a mayor; también es el orden en que se muestran. */
export const OUTCOME_ORDER = [
  ImportOutcome.Accepted,
  ImportOutcome.Normalized,
  ImportOutcome.AcceptedWithObservations,
  ImportOutcome.Rejected,
] as const;

/**
 * Qué hace cada motivo con la fila (ADR-016): la normaliza, la deja con una observación o la
 * rechaza. Sirve para agrupar los motivos en el resumen; el resultado de cada fila lo da la API.
 */
export const REASON_OUTCOME: Record<ImportReason, ImportOutcome> = {
  [ImportReason.TrimmedSpaces]: ImportOutcome.Normalized,
  [ImportReason.UppercasedCodes]: ImportOutcome.Normalized,
  [ImportReason.DateConverted]: ImportOutcome.Normalized,
  [ImportReason.CategoryDeduced]: ImportOutcome.AcceptedWithObservations,
  [ImportReason.UpdatedBeforeAdded]: ImportOutcome.AcceptedWithObservations,
  [ImportReason.EmptyDescription]: ImportOutcome.AcceptedWithObservations,
  [ImportReason.NonNumericSourceId]: ImportOutcome.AcceptedWithObservations,
  [ImportReason.RepeatedSourceId]: ImportOutcome.AcceptedWithObservations,
  [ImportReason.ColumnCount]: ImportOutcome.Rejected,
  [ImportReason.InvalidUpcCode]: ImportOutcome.Rejected,
  [ImportReason.MissingSubCategory]: ImportOutcome.Rejected,
  [ImportReason.InvalidSubCategoryFormat]: ImportOutcome.Rejected,
  [ImportReason.InvalidCategoryFormat]: ImportOutcome.Rejected,
  [ImportReason.CategoryContradiction]: ImportOutcome.Rejected,
  [ImportReason.InvalidDate]: ImportOutcome.Rejected,
  [ImportReason.MissingAuditUser]: ImportOutcome.Rejected,
  [ImportReason.ExactDuplicate]: ImportOutcome.Rejected,
  [ImportReason.DuplicateUpcCode]: ImportOutcome.Rejected,
};

/** El resultado más grave de los hallazgos; sin hallazgos, aceptada. */
export function outcomeOf(reasons: readonly ImportReason[]): ImportOutcome {
  return reasons.reduce<ImportOutcome>(
    (worst, reason) =>
      OUTCOME_ORDER.indexOf(REASON_OUTCOME[reason]) > OUTCOME_ORDER.indexOf(worst)
        ? REASON_OUTCOME[reason]
        : worst,
    ImportOutcome.Accepted,
  );
}

/** Productos de las filas válidas: los nuevos y los que ya existían por su UPC (sin cambios). */
export interface ProductCounts {
  valid: number;
  inserted: number;
  existing: number;
}

/** Una carga en el histórico (`GET /imports`). */
export interface ImportBatch {
  id: number;
  fileName: string;
  /** Bytes. */
  fileSize: number;
  source: ImportSource;
  uploadedBy: string;
  /** ISO 8601 UTC. */
  startedAt: string;
  /** ISO 8601 UTC; `null` mientras se procesa. */
  finishedAt: string | null;
  status: ImportStatus;
  /** Filas de datos del archivo, sin el encabezado. */
  totalRows: number;
  outcomes: OutcomeCounts;
  products: ProductCounts;
  /** Por qué no se pudo procesar el archivo, si falló entero. */
  failure: string | null;
}

/** Resumen de una carga (`GET /imports/:id`): lo del histórico más lo que dejó en la base. */
export interface ImportSummary extends ImportBatch {
  categories: number;
  subCategories: number;
  /** Usuarios de auditoría que no existían y se dieron de alta. */
  usersInserted: string[];
  /** Filas rechazadas agrupadas por su motivo principal. */
  rejectedByReason: Partial<Record<ImportReason, number>>;
  /** Columna del archivo que llenó cada campo; `null` si no se usó. */
  mapping: Record<ImportFieldKey, string | null>;
  /** Encabezado del archivo, para mostrar las filas originales. */
  headers: string[];
}

/** Avance de una carga en proceso: lo único que se consulta mientras se espera. */
export interface ImportProgress {
  status: ImportStatus;
  processedRows: number;
  totalRows: number;
}

/** Hallazgo de una fila: el motivo estable y el texto que arma la API. */
export interface ImportFinding {
  code: ImportReason;
  message: string;
}

/** Una fila del reporte (`GET /imports/:id/rows`), con la misma forma que el reporte de la CLI. */
export interface ImportRow {
  /** Línea del archivo, contando el encabezado como la 1. */
  line: number;
  sourceId: string;
  outcome: ImportOutcome;
  reasons: ImportFinding[];
  /** Celdas tal como venían. */
  original: string[];
  /** Valores que se guardaron; `null` si la fila se rechazó. */
  normalized: Record<ImportFieldKey, string | number | null> | null;
  /** `null` si la fila se rechazó. */
  persistence: PersistenceStatus | null;
}

/** Lo que se envía al iniciar una carga: el archivo tal cual y el mapeo elegido. */
export interface ImportRequest {
  fileName: string;
  fileSize: number;
  text: string;
  delimiter: string;
  headers: string[];
  mapping: ColumnMapping;
}

/** El reporte completo, para descargarlo. */
export interface ImportReportFile {
  fileName: string;
  mediaType: string;
  content: string;
}

export const rowsWithIssues = (counts: OutcomeCounts) =>
  counts[ImportOutcome.Normalized] +
  counts[ImportOutcome.AcceptedWithObservations] +
  counts[ImportOutcome.Rejected];

export const loadedRows = (counts: OutcomeCounts) =>
  counts[ImportOutcome.Accepted] +
  counts[ImportOutcome.Normalized] +
  counts[ImportOutcome.AcceptedWithObservations];

/* Histórico ------------------------------------------------------------------------------------ */

export const IMPORT_HISTORY_SORT_KEYS = ['started', 'file', 'user', 'rows', 'rejected'] as const;
export type ImportHistorySortKey = (typeof IMPORT_HISTORY_SORT_KEYS)[number];
export type ImportHistoryQuery = TableQuery<ImportHistorySortKey>;

export const IMPORT_HISTORY_RULES: TableRules<ImportBatch, ImportHistorySortKey> = {
  matches: (batch, search) => {
    const q = normalizeText(search);
    return (
      !q ||
      normalizeText(batch.fileName).includes(q) ||
      normalizeText(batch.uploadedBy).includes(q) ||
      String(batch.id) === q.replace('#', '')
    );
  },
  sortValue: (batch, key) => {
    switch (key) {
      case 'started':
        return Date.parse(batch.startedAt);
      case 'file':
        return batch.fileName;
      case 'user':
        return batch.uploadedBy;
      case 'rows':
        return batch.totalRows;
      case 'rejected':
        return batch.outcomes[ImportOutcome.Rejected];
    }
  },
};

/* Filas del resumen ---------------------------------------------------------------------------- */

/** Filtro de filas: las que tuvieron algún hallazgo (por defecto), todas o un resultado. */
export const IMPORT_ROW_FILTERS = ['issues', ...OUTCOME_ORDER, 'all'] as const;
export type ImportRowFilter = (typeof IMPORT_ROW_FILTERS)[number];
export const DEFAULT_ROW_FILTER: ImportRowFilter = 'issues';

export const IMPORT_ROW_SORT_KEYS = ['line', 'sourceId', 'outcome'] as const;
export type ImportRowSortKey = (typeof IMPORT_ROW_SORT_KEYS)[number];
export type ImportRowQuery = TableQuery<ImportRowSortKey> & { filter: ImportRowFilter };

export function rowPassesFilter(row: ImportRow, filter: ImportRowFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'issues') return row.outcome !== ImportOutcome.Accepted;
  return row.outcome === filter;
}

/** Cuántas filas deja ver cada filtro, para mostrarlo en su pestaña. */
export function filterCount(counts: OutcomeCounts, filter: ImportRowFilter): number {
  if (filter === 'all') return OUTCOME_ORDER.reduce((sum, o) => sum + counts[o], 0);
  if (filter === 'issues') return rowsWithIssues(counts);
  return counts[filter];
}

export const IMPORT_ROW_RULES: TableRules<ImportRow, ImportRowSortKey> = {
  /** Por Id de origen, UPC o descripción, tal como venían en el archivo. */
  matches: (row, search) => {
    const q = normalizeText(search);
    if (!q) return true;
    const digits = stripWhitespace(q);
    return (
      row.sourceId === q ||
      row.original.some((cell) => normalizeText(cell).includes(q)) ||
      (digits.length > 3 && row.original.some((cell) => cell.includes(digits)))
    );
  },
  sortValue: (row, key) => {
    switch (key) {
      case 'line':
        return row.line;
      case 'sourceId':
        return Number.isFinite(Number(row.sourceId)) ? Number(row.sourceId) : row.sourceId;
      case 'outcome':
        return OUTCOME_ORDER.indexOf(row.outcome);
    }
  },
};
