/** Separadores que se aceptan: coma (el del archivo de referencia) y punto y coma (Excel en español). */
export const CSV_DELIMITERS = [',', ';'] as const;
export type CsvDelimiter = (typeof CSV_DELIMITERS)[number];

const QUOTE = '"';
const BOM = '﻿';

/** El separador es el que más aparece en la primera línea; a igualdad, la coma. */
export function detectDelimiter(text: string): CsvDelimiter {
  const firstLine = text.replace(BOM, '').split(/\r?\n/, 1)[0] ?? '';
  const count = (d: string) => firstLine.split(d).length - 1;
  return count(';') > count(',') ? ';' : ',';
}

/**
 * Lee un CSV (RFC 4180): campos entre comillas con separadores, saltos de línea y comillas
 * dobladas dentro. No recorta espacios ni corrige nada: lo que se ve es lo que trae el archivo,
 * porque normalizar le toca a la API. Las líneas vacías se descartan.
 */
export function parseCsv(text: string, delimiter: CsvDelimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const source = text.startsWith(BOM) ? text.slice(1) : text;

  const endField = () => {
    row.push(field);
    field = '';
  };
  const endRow = () => {
    endField();
    if (row.length > 1 || row[0] !== '') rows.push(row);
    row = [];
  };

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === QUOTE && source[i + 1] === QUOTE) {
        field += QUOTE;
        i += 1;
      } else if (char === QUOTE) {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === QUOTE && field === '') {
      quoted = true;
    } else if (char === delimiter) {
      endField();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i += 1;
      endRow();
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length > 0) endRow();
  return rows;
}
