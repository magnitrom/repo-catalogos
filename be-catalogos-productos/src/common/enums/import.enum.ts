/** Estado de una carga del histórico (diseño 015, 4.1). */
export enum ImportStatus {
  Processing = 'processing',
  Completed = 'completed',
  Failed = 'failed',
}

/** Por dónde entró la carga: el comando `db:load` o la web. */
export enum ImportSource {
  Cli = 'cli',
  Web = 'web',
}

/**
 * Campos que el mapeo llena con una columna del archivo, en el orden de la cabecera de referencia
 * (`CsvColumn`): el índice de cada uno es su posición en la fila que evalúa la política.
 */
export enum ImportField {
  SourceId = 'sourceId',
  UpcDescription = 'upcDescription',
  UpcCode = 'upcCode',
  CategoryCode = 'categoryCode',
  SubCategoryCode = 'subCategoryCode',
  DateAdded = 'dateAdded',
  UpdatedDate = 'updatedDate',
  AddedBy = 'addedBy',
  ModifiedBy = 'modifiedBy',
}

/** Filtros de `GET /imports/:id/rows` además de cada `ImportOutcome`. */
export enum ImportRowsFilter {
  /** Todo menos `accepted`. */
  Issues = 'issues',
  All = 'all',
}

/** Columnas por las que se puede ordenar `GET /imports`. */
export enum ImportSortField {
  StartedAt = 'startedAt',
  FileName = 'fileName',
  UploadedBy = 'uploadedBy',
  TotalRows = 'totalRows',
  Rejected = 'rejected',
}

/** Columnas por las que se puede ordenar `GET /imports/:id/rows`. */
export enum ImportRowSortField {
  Line = 'line',
  SourceId = 'sourceId',
  /** Por gravedad: `accepted` < `normalized` < `accepted_with_observations` < `rejected`. */
  Outcome = 'outcome',
}

/** Partes del `multipart/form-data` de `POST /imports`; nombran el campo en `details`. */
export enum ImportPart {
  File = 'file',
  Mapping = 'mapping',
}
