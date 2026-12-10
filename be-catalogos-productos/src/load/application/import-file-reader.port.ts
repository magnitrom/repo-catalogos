import type { RawRow } from '../domain/import-policy';

/** Encabezado y filas de un archivo subido. */
export interface ParsedFile {
  headers: string[];
  rows: RawRow[];
}

/**
 * Lee el contenido de un CSV subido. Lanza `InvalidImportFileError` si no está en UTF-8 o no se
 * puede leer como CSV.
 */
export interface ImportFileReader {
  read(content: Uint8Array): ParsedFile;
}
