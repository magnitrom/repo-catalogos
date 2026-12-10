import { readFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import type { CatalogSource } from '../application/catalog-source.port';
import { CSV_HEADER, type RawRow } from '../domain/import-policy';

export class InvalidCsvHeaderError extends Error {
  constructor(found: string[]) {
    super(
      `Cabecera del CSV inválida. Se esperaba "${CSV_HEADER.join(',')}" y se encontró "${found.join(',')}". No se cargó nada.`,
    );
  }
}

interface ParsedRecord {
  record: string[];
  info: { lines: number };
}

/**
 * Adaptador de `CatalogSource` sobre `csv-parse`. Acepta filas con más o menos columnas para que la
 * política las evalúe y las rechace con motivo, en lugar de abortar la carga entera.
 */
export class CsvCatalogSource implements CatalogSource {
  constructor(private readonly path: string) {}

  async read(): Promise<RawRow[]> {
    const content = await readFile(this.path, 'utf8');
    const records = parse(content, {
      bom: true,
      info: true,
      relax_column_count: true,
      skip_empty_lines: true,
    }) as unknown as ParsedRecord[];
    const [header, ...data] = records;
    const found = header?.record.map((h) => h.trim()) ?? [];
    if (found.join(',') !== CSV_HEADER.join(',')) throw new InvalidCsvHeaderError(found);
    return data.map(({ record, info }) => ({ line: info.lines, fields: record }));
  }
}
