import type { ImportOutcome } from '../domain/import-policy';

export type Persistence = 'inserted' | 'existing' | null;

export interface ReportRow {
  line: number;
  sourceId: string;
  outcome: ImportOutcome;
  reasons: string[];
  original: string[];
  normalized: Record<string, string | number | null> | null;
  persistence: Persistence;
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
  rejectedByReason: Record<string, number>;
  reportPath: string;
}

/** Guarda el detalle fila por fila de una carga. */
export interface LoadReport {
  /** @returns ruta del reporte escrito. */
  write(report: LoadReportData): Promise<string>;
}

export const LOAD_REPORT = Symbol('LOAD_REPORT');
