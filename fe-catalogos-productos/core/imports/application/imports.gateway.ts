import type { Page } from '@/core/shared/domain/table-query';
import type {
  ImportBatch,
  ImportHistoryQuery,
  ImportProgress,
  ImportReportFile,
  ImportRequest,
  ImportRow,
  ImportRowQuery,
  ImportSummary,
} from '../domain/import-batch';

/** Puerto de salida de la carga masiva. Contrato propuesto a la API en SOL-002. */
export interface ImportsGateway {
  /** Una página del histórico de cargas. */
  history(query: ImportHistoryQuery): Promise<Page<ImportBatch>>;
  summary(id: number): Promise<ImportSummary>;
  /** Una página de las filas del reporte, filtradas por resultado. */
  rows(id: number, query: ImportRowQuery): Promise<Page<ImportRow>>;
  /** Sube el archivo con su mapeo; la carga sigue en segundo plano. */
  start(request: ImportRequest): Promise<ImportBatch>;
  /** Consulta liviana mientras la carga se procesa; no enciende el spinner central. */
  progress(id: number): Promise<ImportProgress>;
  report(id: number): Promise<ImportReportFile>;
}

/** Métodos que se consultan en segundo plano: la pantalla muestra su propio avance. */
export const IMPORTS_BACKGROUND_METHODS = ['progress'] as const satisfies (keyof ImportsGateway)[];
