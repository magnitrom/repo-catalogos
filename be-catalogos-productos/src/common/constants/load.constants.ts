import { ImportOutcome } from '../enums/import-outcome.enum';

/** Parámetros del comando `npm run db:load`. */
export const LoadSettings = {
  /** Carpeta de los reportes, relativa a la carpeta del proyecto (ignorada por git). */
  ReportsDirectory: 'reports',
  ReportFilePrefix: 'load-',
  ReportFileExtension: '.json',
  /** La carga de 111 productos y sus catálogos cabe de sobra; el valor por defecto (5 s) no. */
  TransactionTimeoutMs: 60_000,
  /** Une los campos de una fila para detectar duplicados exactos; no aparece en un CSV de texto. */
  RowKeySeparator: '\u0001',
  /** Sangría del JSON del reporte. */
  ReportIndent: 2,
  /** Ancho de la columna de etiquetas del resumen en consola. */
  SummaryLabelWidth: 28,
} as const;

/** Límites y parámetros de la carga por la web (diseño 015, 4.3). */
export const ImportLimits = {
  /** Tamaño máximo del archivo: 5 MB. Más grande → 413. */
  MaxFileBytes: 5 * 1024 * 1024,
  /** Filas de datos como máximo, sin contar el encabezado. */
  MaxRows: 20_000,
  /** Filas que se evalúan antes de ceder el event loop y publicar el avance. */
  ChunkSize: 500,
  /** Filas del reporte por `INSERT` dentro de la transacción. */
  RowsInsertBatch: 1_000,
  /** Extensión que debe tener el archivo subido. */
  FileExtension: '.csv',
  /** Separadores admitidos; se elige el que más aparece en el encabezado. */
  Delimiters: [',', ';'],
  /** Quién figura como autor de las cargas hechas con `npm run db:load`. */
  CliUploader: 'consola',
} as const;

/** Gravedad de cada resultado, para ordenar las filas: de la más leve a la más grave. */
export const OUTCOME_SEVERITY: Readonly<Record<ImportOutcome, number>> = {
  [ImportOutcome.Accepted]: 0,
  [ImportOutcome.Normalized]: 1,
  [ImportOutcome.AcceptedWithObservations]: 2,
  [ImportOutcome.Rejected]: 3,
};
