import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { CSV_DELIMITER, CSV_HEADER, FILE_ENCODING } from '../../common/constants';
import { DomainError } from '../../common/domain/domain-error';
import { DomainErrorCode } from '../../common/enums';
import { ERROR_MESSAGES } from '../../common/messages';
import type { CatalogSource, SourceFile } from '../application/catalog-source.port';
import { parseCsvText } from './csv-text';

export class InvalidCsvHeaderError extends DomainError {
  readonly code = DomainErrorCode.InvalidCsvHeader;

  constructor(found: string[]) {
    super(
      ERROR_MESSAGES.invalidCsvHeader(CSV_HEADER.join(CSV_DELIMITER), found.join(CSV_DELIMITER)),
    );
  }
}

/** Adaptador de `CatalogSource` para la consola: el CSV de `CSV_PATH` con la cabecera exacta. */
export class CsvCatalogSource implements CatalogSource {
  constructor(private readonly path: string) {}

  async read(): Promise<SourceFile> {
    const content = await readFile(this.path);
    const { headers, rows } = parseCsvText(content.toString(FILE_ENCODING));
    if (headers.join(CSV_DELIMITER) !== CSV_HEADER.join(CSV_DELIMITER)) {
      throw new InvalidCsvHeaderError(headers);
    }
    return { fileName: basename(this.path), fileSize: content.length, headers, rows };
  }
}
