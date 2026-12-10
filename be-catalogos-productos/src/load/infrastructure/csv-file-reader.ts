import { ImportPart } from '../../common/enums';
import { IMPORT_FILE_MESSAGES as M } from '../../common/messages';
import type { ImportFileReader, ParsedFile } from '../application/import-file-reader.port';
import { InvalidImportFileError } from '../domain/imports.errors';
import { CsvError, parseCsvText } from './csv-text';

const problem = (message: string) =>
  new InvalidImportFileError([{ field: ImportPart.File, message }]);

/** Lee un CSV subido: UTF-8 estricto (un byte inválido es 400) y separador `,` o `;`. */
export class CsvFileReader implements ImportFileReader {
  read(content: Uint8Array): ParsedFile {
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(content);
    } catch {
      throw problem(M.notUtf8);
    }
    try {
      return parseCsvText(text);
    } catch (error) {
      if (error instanceof CsvError) {
        throw problem(M.unreadable(typeof error.lines === 'number' ? error.lines : 1));
      }
      throw error;
    }
  }
}
