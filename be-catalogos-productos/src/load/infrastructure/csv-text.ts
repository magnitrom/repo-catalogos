import { CsvError, parse } from 'csv-parse/sync';
import { ImportLimits, LINE_BREAK } from '../../common/constants';
import type { RawRow } from '../domain/import-policy';

interface ParsedRecord {
  record: string[];
  info: { lines: number };
}

/** Encabezado y filas de un CSV ya decodificado. */
export interface CsvContent {
  headers: string[];
  rows: RawRow[];
}

/** El separador admitido que más aparece en la primera línea; si empatan, la coma. */
export function detectDelimiter(text: string): string {
  const firstLine = text.split(LINE_BREAK, 1)[0] ?? '';
  const count = (d: string) => firstLine.split(d).length - 1;
  return [...ImportLimits.Delimiters].sort((a, b) => count(b) - count(a))[0]!;
}

/**
 * Lee el texto con `csv-parse`. Acepta filas con más o menos columnas para que la política las
 * evalúe y las rechace con motivo, en lugar de abortar la carga entera. Lanza `CsvError` si el
 * archivo no se puede leer (comillas sin cerrar).
 */
export function parseCsvText(text: string): CsvContent {
  const records = parse(text, {
    bom: true,
    delimiter: detectDelimiter(text),
    info: true,
    relax_column_count: true,
    skip_empty_lines: true,
  }) as unknown as ParsedRecord[];
  const [header, ...data] = records;
  return {
    headers: header?.record.map((h) => h.trim()) ?? [],
    rows: data.map(({ record, info }) => ({ line: info.lines, fields: record })),
  };
}

export { CsvError };
