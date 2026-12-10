/** Qué pasó en la base con una fila válida de la carga. */
export enum PersistenceStatus {
  Inserted = 'inserted',
  /** Ya existía por su UPC y no se modificó (ADR-017). */
  Existing = 'existing',
}
