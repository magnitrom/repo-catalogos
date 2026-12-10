import { normalizeText } from '@/common/utils';

/**
 * Campos del producto que llena la carga, en el orden del archivo de referencia
 * (`data/productos.csv`). `header` es el nombre de columna esperado; con él se propone el mapeo.
 * `example` es la primera fila de ese archivo.
 */
export const IMPORT_FIELDS = [
  { key: 'sourceId', header: 'Id', required: false, example: '1' },
  {
    key: 'upcDescription',
    header: 'UpcDescription',
    required: false,
    example: 'Bebida Energizante Sin Azúcar 473ml Pack 6',
  },
  { key: 'upcCode', header: 'UpcCode', required: true, example: '795106933306' },
  { key: 'categoryCode', header: 'CategoryCode', required: false, example: 'BEB' },
  { key: 'subCategoryCode', header: 'SubCategoryCode', required: true, example: 'BEB-ENE' },
  { key: 'dateAdded', header: 'DateAdded', required: true, example: '2025-11-26T17:03:38Z' },
  { key: 'updatedDate', header: 'UpdatedDate', required: true, example: '2025-11-30T17:03:38Z' },
  { key: 'addedBy', header: 'AddedBy', required: true, example: 'dhernandez' },
  { key: 'modifiedBy', header: 'ModifiedBy', required: true, example: 'kmartinez' },
] as const satisfies readonly { key: string; header: string; required: boolean; example: string }[];

export type ImportField = (typeof IMPORT_FIELDS)[number];
export type ImportFieldKey = ImportField['key'];

/**
 * Columna del archivo (índice desde 0) que llena cada campo; `null` si no se usa. Los opcionales
 * tienen respaldo en la política de la API: el Id de origen solo se informa, la descripción vacía
 * se guarda nula y la categoría se deduce de la subcategoría (ADR-017).
 */
export type ColumnMapping = Record<ImportFieldKey, number | null>;

const key = (text: string) => normalizeText(text).replace(/[\s_-]/g, '');

/** Propone el mapeo por el nombre de cada columna, sin distinguir mayúsculas, tildes ni separadores. */
export function suggestMapping(headers: readonly string[]): ColumnMapping {
  const byName = new Map(headers.map((h, index) => [key(h), index]));
  return Object.fromEntries(
    IMPORT_FIELDS.map((f) => [f.key, byName.get(key(f.header)) ?? null]),
  ) as ColumnMapping;
}

/** Campos que se mapearon solos porque la columna se llama igual que el campo esperado. */
export function isSuggested(
  mapping: ColumnMapping,
  headers: readonly string[],
  field: ImportFieldKey,
) {
  const index = mapping[field];
  return index !== null && suggestMapping(headers)[field] === index;
}

export interface MappingProblems {
  /** Obligatorios sin columna. */
  missing: ImportFieldKey[];
  /** Columnas elegidas para más de un campo, con los campos que la comparten. */
  repeated: { column: number; fields: ImportFieldKey[] }[];
}

/** Lo que impide seguir: obligatorios sin columna o una columna usada dos veces. */
export function mappingProblems(mapping: ColumnMapping): MappingProblems {
  const missing = IMPORT_FIELDS.filter((f) => f.required && mapping[f.key] === null).map(
    (f) => f.key,
  );
  const byColumn = new Map<number, ImportFieldKey[]>();
  for (const f of IMPORT_FIELDS) {
    const column = mapping[f.key];
    if (column !== null) byColumn.set(column, [...(byColumn.get(column) ?? []), f.key]);
  }
  const repeated = [...byColumn]
    .filter(([, fields]) => fields.length > 1)
    .map(([column, fields]) => ({ column, fields }));
  return { missing, repeated };
}

export function isMappingValid(mapping: ColumnMapping): boolean {
  const problems = mappingProblems(mapping);
  return problems.missing.length === 0 && problems.repeated.length === 0;
}

/** Valor de un campo en una fila según el mapeo; `null` si el campo no se usa o falta la celda. */
export function mappedValue(
  row: readonly string[],
  mapping: ColumnMapping,
  field: ImportFieldKey,
): string | null {
  const column = mapping[field];
  return column === null ? null : (row[column] ?? null);
}

/** Columnas del archivo que ningún campo usa: se ignoran al cargar. */
export function unusedColumns(headers: readonly string[], mapping: ColumnMapping): number[] {
  const used = new Set(Object.values(mapping));
  return headers.map((_, index) => index).filter((index) => !used.has(index));
}
