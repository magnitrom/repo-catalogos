/**
 * Resultado de una fila de la carga masiva (ADR-016 de la API). Si una fila tiene varios
 * hallazgos, gana el más grave: rechazada > con observaciones > normalizada > aceptada.
 */
export enum ImportOutcome {
  Accepted = 'accepted',
  Normalized = 'normalized',
  AcceptedWithObservations = 'accepted_with_observations',
  Rejected = 'rejected',
}

/** Motivo estable de un hallazgo; el texto para personas lo trae la API en cada fila. */
export enum ImportReason {
  ColumnCount = 'column_count',
  TrimmedSpaces = 'trimmed_spaces',
  UppercasedCodes = 'uppercased_codes',
  InvalidUpcCode = 'invalid_upc_code',
  MissingSubCategory = 'missing_sub_category',
  InvalidSubCategoryFormat = 'invalid_sub_category_format',
  CategoryDeduced = 'category_deduced',
  InvalidCategoryFormat = 'invalid_category_format',
  CategoryContradiction = 'category_contradiction',
  DateConverted = 'date_converted',
  InvalidDate = 'invalid_date',
  UpdatedBeforeAdded = 'updated_before_added',
  EmptyDescription = 'empty_description',
  MissingAuditUser = 'missing_audit_user',
  NonNumericSourceId = 'non_numeric_source_id',
  ExactDuplicate = 'exact_duplicate',
  DuplicateUpcCode = 'duplicate_upc_code',
  RepeatedSourceId = 'repeated_source_id',
}

/** Qué pasó en la base con una fila válida. */
export enum PersistenceStatus {
  Inserted = 'inserted',
  /** Ya existía por su UPC y no se modificó (ADR-017). */
  Existing = 'existing',
}

/** Estado de una carga en el histórico. */
export enum ImportStatus {
  Processing = 'processing',
  Completed = 'completed',
  /** El archivo no se pudo procesar entero (encabezado, codificación); no se guardó nada. */
  Failed = 'failed',
}

/** Por dónde entró la carga: la inicial va por línea de comandos (ADR-012), el resto por la web. */
export enum ImportSource {
  Cli = 'cli',
  Web = 'web',
}
