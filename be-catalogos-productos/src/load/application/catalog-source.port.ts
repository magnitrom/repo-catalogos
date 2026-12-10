import type { RawRow } from '../domain/import-policy';

/** Archivo leído: su nombre y tamaño, el encabezado y las filas de datos. */
export interface SourceFile {
  fileName: string;
  /** Bytes. */
  fileSize: number;
  headers: string[];
  /** Filas de datos (sin cabecera) con su número de línea en el origen. */
  rows: RawRow[];
}

/** Origen de las filas del catálogo para la consola. */
export interface CatalogSource {
  read(): Promise<SourceFile>;
}
