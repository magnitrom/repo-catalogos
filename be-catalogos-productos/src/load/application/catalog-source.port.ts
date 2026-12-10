import type { RawRow } from '../domain/import-policy';

/** Origen de las filas del catálogo. */
export interface CatalogSource {
  /** Devuelve las filas de datos (sin cabecera) con su número de línea en el origen. */
  read(): Promise<RawRow[]>;
}

export const CATALOG_SOURCE = Symbol('CATALOG_SOURCE');
