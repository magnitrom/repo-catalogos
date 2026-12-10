import { ImportReason } from '../enums/import-reason.enum';

/** Nombre corto de cada motivo, para el resumen de la carga. */
export const IMPORT_REASON_LABELS: Readonly<Record<ImportReason, string>> = {
  [ImportReason.ColumnCount]: 'Cantidad de columnas inválida',
  [ImportReason.TrimmedSpaces]: 'Espacios al borde',
  [ImportReason.UppercasedCodes]: 'Códigos en minúsculas',
  [ImportReason.InvalidUpcCode]: 'UpcCode inválido',
  [ImportReason.MissingSubCategory]: 'SubCategoryCode vacío',
  [ImportReason.InvalidSubCategoryFormat]: 'SubCategoryCode con formato inválido',
  [ImportReason.CategoryDeduced]: 'CategoryCode deducido',
  [ImportReason.InvalidCategoryFormat]: 'CategoryCode con formato inválido',
  [ImportReason.CategoryContradiction]: 'Contradicción entre categoría y subcategoría',
  [ImportReason.DateConverted]: 'Fecha convertida',
  [ImportReason.InvalidDate]: 'Fecha inválida',
  [ImportReason.UpdatedBeforeAdded]: 'Modificación anterior al alta',
  [ImportReason.EmptyDescription]: 'UpcDescription vacía',
  [ImportReason.MissingAuditUser]: 'Usuario de auditoría vacío',
  [ImportReason.NonNumericSourceId]: 'Id de origen no numérico',
  [ImportReason.ExactDuplicate]: 'Duplicado exacto',
  [ImportReason.DuplicateUpcCode]: 'UpcCode duplicado',
  [ImportReason.RepeatedSourceId]: 'Id de origen repetido',
};

/** Texto de cada motivo para el reporte por fila, con los datos de la fila. */
export const IMPORT_MESSAGES = {
  [ImportReason.ColumnCount]: (expected: number, found: number) =>
    `Cantidad de columnas inválida: se esperaban ${expected} y hay ${found} (columnas desplazadas)`,
  [ImportReason.TrimmedSpaces]: (columns: string) => `Se quitaron espacios al borde en: ${columns}`,
  [ImportReason.UppercasedCodes]: () =>
    'Códigos de categoría y subcategoría convertidos a mayúsculas',
  [ImportReason.InvalidUpcCode]: (upc: string, length: number) =>
    `UpcCode inválido "${upc}": debe tener exactamente ${length} dígitos`,
  [ImportReason.MissingSubCategory]: () => 'SubCategoryCode vacío: es obligatorio',
  [ImportReason.InvalidSubCategoryFormat]: (sub: string) =>
    `SubCategoryCode con formato inválido "${sub}": se espera CATEGORIA-SUB`,
  [ImportReason.CategoryDeduced]: (category: string, sub: string) =>
    `CategoryCode vacío: se dedujo "${category}" de la subcategoría "${sub}"`,
  [ImportReason.InvalidCategoryFormat]: (category: string) =>
    `CategoryCode con formato inválido "${category}"`,
  [ImportReason.CategoryContradiction]: (sub: string, prefix: string, category: string) =>
    `Contradicción: la subcategoría "${sub}" pertenece a "${prefix}", no a "${category}"`,
  [ImportReason.DateConverted]: (column: string, from: string, to: string) =>
    `${column} convertida de "${from}" a "${to}" (se asume UTC, como el resto del archivo)`,
  [ImportReason.InvalidDate]: (column: string, value: string) =>
    `${column} inválida: "${value}" no es una fecha UTC ISO 8601 existente`,
  [ImportReason.UpdatedBeforeAdded]: () =>
    'UpdatedDate es anterior a DateAdded; se conservan las fechas originales',
  [ImportReason.EmptyDescription]: () => 'UpcDescription vacía: se guarda como nula',
  [ImportReason.MissingAuditUser]: (column: string) => `${column} vacío: es obligatorio`,
  [ImportReason.NonNumericSourceId]: (id: string) =>
    `Id de origen no numérico "${id}": se guarda nulo`,
  [ImportReason.ExactDuplicate]: (firstLine: number) =>
    `Duplicado exacto: igual a la línea ${firstLine}`,
  [ImportReason.DuplicateUpcCode]: (upc: string, firstLine: number, firstSourceId: string) =>
    `UpcCode duplicado: ${upc} ya aparece en la línea ${firstLine} (Id ${firstSourceId}); se conserva la primera aparición`,
  [ImportReason.RepeatedSourceId]: (sourceId: string, firstLine: number) =>
    `Id de origen ${sourceId} repetido (también en la línea ${firstLine}); se carga porque el UPC es distinto`,
} satisfies Record<ImportReason, (...args: never[]) => string>;

export type ImportMessageArgs<R extends ImportReason> = Parameters<(typeof IMPORT_MESSAGES)[R]>;
