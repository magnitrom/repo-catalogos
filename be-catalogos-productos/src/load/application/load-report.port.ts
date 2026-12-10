import type { ImportOutcome, ImportReason, PersistenceStatus } from '../../common/enums';
import type { ImportFinding } from '../domain/import-finding';

export interface ReportRow {
  line: number;
  sourceId: string;
  outcome: ImportOutcome;
  reasons: ImportFinding[];
  original: string[];
  normalized: Record<string, string | number | null> | null;
  /** `null` si la fila fue rechazada. */
  persistence: PersistenceStatus | null;
}

export interface LoadReportData {
  generatedAt: string;
  summary: Omit<LoadSummary, 'reportPath'>;
  rows: ReportRow[];
}

export interface LoadSummary {
  totalRows: number;
  outcomes: Record<ImportOutcome, number>;
  categories: number;
  subCategories: number;
  products: { valid: number; inserted: number; existing: number };
  usersInserted: string[];
  /** Filas rechazadas agrupadas por su motivo principal. */
  rejectedByReason: Partial<Record<ImportReason, number>>;
  reportPath: string;
}

/** Guarda el detalle fila por fila de una carga. */
export interface LoadReport {
  /** @returns ruta del reporte escrito. */
  write(report: LoadReportData): Promise<string>;
}
