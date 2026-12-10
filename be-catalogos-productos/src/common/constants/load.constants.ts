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
