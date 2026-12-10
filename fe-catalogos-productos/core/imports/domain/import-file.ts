import { detectDelimiter, parseCsv } from './csv';
import type { CsvDelimiter } from './csv';

/** Límites del archivo que se revisan antes de subirlo. La API vuelve a revisarlos. */
export const ImportLimits = {
  MaxFileBytes: 5 * 1024 * 1024,
  MaxRows: 20_000,
  /** Filas de muestra en el mapeo. */
  PreviewRows: 5,
  Extension: '.csv',
} as const;

/** Archivo ya leído en el navegador: encabezado, filas de datos y el texto tal cual para subirlo. */
export interface ImportFile {
  name: string;
  size: number;
  delimiter: CsvDelimiter;
  headers: string[];
  rows: string[][];
  text: string;
}

export type ImportFileProblem = 'notCsv' | 'tooLarge' | 'empty' | 'noRows' | 'tooManyRows';

export type ReadResult = { ok: true; file: ImportFile } | { ok: false; problem: ImportFileProblem };

/** Lo que se puede saber del archivo sin leerlo: extensión y tamaño. */
export function checkFileMeta(name: string, size: number): ImportFileProblem | null {
  if (!name.toLowerCase().endsWith(ImportLimits.Extension)) return 'notCsv';
  if (size > ImportLimits.MaxFileBytes) return 'tooLarge';
  if (size === 0) return 'empty';
  return null;
}

/** Lee el contenido: la primera fila es el encabezado y debe haber al menos una fila de datos. */
export function readImportFile(name: string, size: number, text: string): ReadResult {
  const meta = checkFileMeta(name, size);
  if (meta) return { ok: false, problem: meta };
  const delimiter = detectDelimiter(text);
  const [headers, ...rows] = parseCsv(text, delimiter);
  if (!headers) return { ok: false, problem: 'empty' };
  if (rows.length === 0) return { ok: false, problem: 'noRows' };
  if (rows.length > ImportLimits.MaxRows) return { ok: false, problem: 'tooManyRows' };
  return { ok: true, file: { name, size, delimiter, headers, rows, text } };
}

/**
 * Filas cuya cantidad de columnas no coincide con el encabezado. Es lo único que se avisa antes de
 * subir: la API las rechazará (`column_count`) y el resto de las reglas son suyas.
 */
export function misalignedRows(file: Pick<ImportFile, 'headers' | 'rows'>): number[] {
  return file.rows.flatMap((row, i) => (row.length === file.headers.length ? [] : [i + 2]));
}
