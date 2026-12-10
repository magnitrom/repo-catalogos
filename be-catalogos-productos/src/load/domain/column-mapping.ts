import { CSV_DELIMITER, CSV_HEADER } from '../../common/constants';
import { ImportField, ImportPart } from '../../common/enums';
import { IMPORT_FILE_MESSAGES as M } from '../../common/messages';

/**
 * Cómo leer una fila del archivo: cuántas celdas debe tener (las del encabezado) y de qué celda sale
 * cada campo, en el orden de `ImportField`. `null`: el campo no tiene columna y entra vacío.
 */
export interface RowLayout {
  columnCount: number;
  indexes: readonly (number | null)[];
}

/** Campo → nombre de la columna que lo llenó, o `null` si no se usó. */
export type ColumnNames = Record<ImportField, string | null>;

/** Un problema del mapeo o del encabezado, con el campo que lo causa. */
export interface MappingProblem {
  field: string;
  message: string;
}

export type MappingResult =
  { layout: RowLayout; names: ColumnNames } | { problems: MappingProblem[] };

const FIELDS = Object.values(ImportField);

/** Posición del campo en la fila que evalúa la política. */
export const fieldIndex = (field: ImportField): number => FIELDS.indexOf(field);

/** El orden del CSV de referencia: el que usa la consola y el que se asume sin mapeo. */
export const REFERENCE_LAYOUT: RowLayout = {
  columnCount: CSV_HEADER.length,
  indexes: CSV_HEADER.map((_, i) => i),
};

/** Sin estos no hay producto; los demás tienen respaldo en ADR-017 (diseño 015, 4.3). */
export const REQUIRED_FIELDS: readonly ImportField[] = [
  ImportField.UpcCode,
  ImportField.SubCategoryCode,
  ImportField.DateAdded,
  ImportField.UpdatedDate,
  ImportField.AddedBy,
  ImportField.ModifiedBy,
];

const fieldOf = (key: string) => `${ImportPart.Mapping}.${key}`;

/**
 * Valida el mapeo (texto JSON de campo → índice de columna) contra el encabezado del archivo. Sin
 * mapeo, o en blanco, el encabezado debe ser el de referencia, igual que en la consola.
 */
export function resolveMapping(
  headers: readonly string[],
  mappingJson: string | undefined,
): MappingResult {
  if (mappingJson === undefined || mappingJson.trim() === '') return referenceMapping(headers);

  let mapping: unknown;
  try {
    mapping = JSON.parse(mappingJson);
  } catch {
    mapping = undefined;
  }
  if (typeof mapping !== 'object' || mapping === null || Array.isArray(mapping)) {
    return { problems: [{ field: ImportPart.Mapping, message: M.mappingNotJson }] };
  }

  const entries = mapping as Record<string, unknown>;
  const problems: MappingProblem[] = Object.keys(entries)
    .filter((key) => !FIELDS.includes(key as ImportField))
    .map((key) => ({ field: fieldOf(key), message: M.unknownField }));
  const usedBy = new Map<number, ImportField>();
  const indexes = FIELDS.map((field) => {
    const value = entries[field];
    if (value === undefined || value === null) {
      if (REQUIRED_FIELDS.includes(field))
        problems.push({ field: fieldOf(field), message: M.requiredField });
      return null;
    }
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < 0 ||
      value >= headers.length
    ) {
      problems.push({ field: fieldOf(field), message: M.columnOutOfRange(headers.length) });
      return null;
    }
    const previous = usedBy.get(value);
    if (previous !== undefined) {
      problems.push({ field: fieldOf(field), message: M.columnRepeated(previous) });
      return null;
    }
    usedBy.set(value, field);
    return value;
  });
  if (problems.length > 0) return { problems };
  return { layout: { columnCount: headers.length, indexes }, names: namesOf(headers, indexes) };
}

function referenceMapping(headers: readonly string[]): MappingResult {
  const found = headers.map((h) => h.trim()).join(CSV_DELIMITER);
  const expected = CSV_HEADER.join(CSV_DELIMITER);
  if (found !== expected) {
    return { problems: [{ field: ImportPart.File, message: M.referenceHeader(expected) }] };
  }
  return { layout: REFERENCE_LAYOUT, names: namesOf(CSV_HEADER, REFERENCE_LAYOUT.indexes) };
}

function namesOf(headers: readonly string[], indexes: readonly (number | null)[]): ColumnNames {
  return Object.fromEntries(
    FIELDS.map((field, i) => {
      const index = indexes[i];
      return [field, index === null || index === undefined ? null : headers[index]!];
    }),
  ) as ColumnNames;
}
