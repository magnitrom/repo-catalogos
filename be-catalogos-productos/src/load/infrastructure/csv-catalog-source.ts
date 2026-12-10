import { readFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import { CSV_DELIMITER, CSV_HEADER, FILE_ENCODING } from '../../common/constants';
import { DomainError } from '../../common/domain/domain-error';
import { DomainErrorCode } from '../../common/enums';
import { ERROR_MESSAGES } from '../../common/messages';
import type { CatalogSource } from '../application/catalog-source.port';
import type { RawRow } from '../domain/import-policy';

export class InvalidCsvHeaderError extends DomainError {
  readonly code = DomainErrorCode.InvalidCsvHeader;

  constructor(found: string[]) {
    super(
      ERROR_MESSAGES.invalidCsvHeader(CSV_HEADER.join(CSV_DELIMITER), found.join(CSV_DELIMITER)),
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
    const content = await readFile(this.path, FILE_ENCODING);
    const records = parse(content, {
      bom: true,
      delimiter: CSV_DELIMITER,
      info: true,
      relax_column_count: true,
      skip_empty_lines: true,
    }) as unknown as ParsedRecord[];
    const [header, ...data] = records;
    const found = header?.record.map((h) => h.trim()) ?? [];
    if (found.join(CSV_DELIMITER) !== CSV_HEADER.join(CSV_DELIMITER)) {
      throw new InvalidCsvHeaderError(found);
    }
    return data.map(({ record, info }) => ({ line: info.lines, fields: record }));
  }
}
