import {
  CSV_HEADER,
  LIST_SEPARATOR,
  Patterns,
  SUB_CATEGORY_SEPARATOR,
  UPC_CODE_LENGTH,
} from '../../common/constants';
import { parseIsoUtc, toIsoUtc, utcDate } from '../../common/domain/iso-date';
import { CsvColumn, ImportField, ImportOutcome, ImportReason } from '../../common/enums';
import { UpcCode } from '../../products/domain/upc-code';
import { fieldIndex, REFERENCE_LAYOUT, type RowLayout } from './column-mapping';
import { finding, type ImportFinding } from './import-finding';

/** Fila tal como sale del archivo (celdas en el orden del archivo), con su número de línea real. */
export interface RawRow {
  line: number;
  fields: string[];
}

/** Fila lista para persistir. */
export interface CatalogRow {
  sourceId: number | null;
  upcDescription: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export interface RowEvaluation {
  line: number;
  sourceId: string;
  outcome: ImportOutcome;
  /** Rechazos, observaciones y normalizaciones, en ese orden. */
  reasons: ImportFinding[];
  original: string[];
  row: CatalogRow | null;
}

/**
 * Política de importación (ADR-017). Principio: no inventar información, no perder registros en
 * silencio y no comprometer la integridad de la base. Acumula los hallazgos de una fila y decide el
 * resultado por precedencia.
 */
class Findings {
  readonly rejections: ImportFinding[] = [];
  readonly observations: ImportFinding[] = [];
  readonly normalizations: ImportFinding[] = [];

  outcome(): ImportOutcome {
    if (this.rejections.length > 0) return ImportOutcome.Rejected;
    if (this.observations.length > 0) return ImportOutcome.AcceptedWithObservations;
    if (this.normalizations.length > 0) return ImportOutcome.Normalized;
    return ImportOutcome.Accepted;
  }

  reasons(): ImportFinding[] {
    return [...this.rejections, ...this.observations, ...this.normalizations];
  }
}

function parseDate(column: CsvColumn, value: string, f: Findings): Date | null {
  const iso = parseIsoUtc(value);
  if (iso) return iso;
  const m = Patterns.DayFirstDateTime.exec(value);
  if (m) {
    const [d, mo, y, h, mi] = m.slice(1, 6).map(Number) as [number, number, number, number, number];
    const date = utcDate(y, mo, d, h, mi, Number(m[6] ?? 0));
    if (date) {
      f.normalizations.push(finding(ImportReason.DateConverted, column, value, toIsoUtc(date)));
      return date;
    }
  }
  f.rejections.push(finding(ImportReason.InvalidDate, column, value));
  return null;
}

/**
 * Evalúa una fila con las reglas 1 a 9 del diseño (ia/planes/004, sección 6). Los duplicados entre
 * filas (reglas 10 y 11) dependen del resto del archivo y los resuelve el caso de uso.
 */
export function evaluateRow(raw: RawRow, layout: RowLayout = REFERENCE_LAYOUT): RowEvaluation {
  const f = new Findings();
  // Las celdas en el orden de la cabecera de referencia; un campo sin columna entra vacío.
  const fields = layout.indexes.map((i) => (i === null ? '' : (raw.fields[i] ?? '')));
  const base = { line: raw.line, sourceId: (fields[0] ?? '').trim(), original: raw.fields };

  // Regla 1: columnas. Una coma sin comillas desplaza todo; no se adivina qué columna sobra.
  if (raw.fields.length !== layout.columnCount) {
    f.rejections.push(finding(ImportReason.ColumnCount, layout.columnCount, raw.fields.length));
    return { ...base, outcome: f.outcome(), reasons: f.reasons(), row: null };
  }

  // Regla 2: espacios al borde.
  const trimmed = fields.map((v) => v.trim());
  const spaced = CSV_HEADER.filter((_, i) => trimmed[i] !== fields[i]);
  if (spaced.length > 0)
    f.normalizations.push(finding(ImportReason.TrimmedSpaces, spaced.join(LIST_SEPARATOR)));

  const [id, description, upc, categoryIn, subIn, addedIn, updatedIn, addedBy, modifiedBy] =
    trimmed as [string, string, string, string, string, string, string, string, string];

  // Regla 3: códigos en mayúsculas.
  let category = categoryIn.toUpperCase();
  const sub = subIn.toUpperCase();
  if (category !== categoryIn || sub !== subIn) {
    f.normalizations.push(finding(ImportReason.UppercasedCodes));
  }

  // Regla 4: UPC. No se completan ceros: en este archivo hacerlo crearía un duplicado.
  if (!UpcCode.isValid(upc)) {
    f.rejections.push(finding(ImportReason.InvalidUpcCode, upc, UPC_CODE_LENGTH));
  }

  // Regla 5: subcategoría obligatoria; categoría deducible de su prefijo.
  if (sub === '') {
    f.rejections.push(finding(ImportReason.MissingSubCategory));
  } else if (!Patterns.SubCategoryCode.test(sub)) {
    f.rejections.push(finding(ImportReason.InvalidSubCategoryFormat, sub));
  } else {
    const prefix = sub.split(SUB_CATEGORY_SEPARATOR)[0] ?? '';
    if (category === '') {
      category = prefix;
      f.observations.push(finding(ImportReason.CategoryDeduced, prefix, sub));
    } else if (!Patterns.CategoryCode.test(category)) {
      f.rejections.push(finding(ImportReason.InvalidCategoryFormat, category));
    } else if (prefix !== category) {
      // Regla 6: dos datos presentes que se contradicen; elegir uno sería inventar.
      f.rejections.push(finding(ImportReason.CategoryContradiction, sub, prefix, category));
    }
  }

  // Regla 7: fechas.
  const dateAdded = parseDate(CsvColumn.DateAdded, addedIn, f);
  const updatedDate = parseDate(CsvColumn.UpdatedDate, updatedIn, f);

  // Regla 8: incoherencia temporal; se conserva el dato original.
  if (dateAdded && updatedDate && updatedDate < dateAdded) {
    f.observations.push(finding(ImportReason.UpdatedBeforeAdded));
  }

  // Regla 9: descripción opcional. Si el mapeo no le dio columna, la ausencia es elegida.
  const unmapped = (field: ImportField) => layout.indexes[fieldIndex(field)] === null;
  if (description === '' && !unmapped(ImportField.UpcDescription)) {
    f.observations.push(finding(ImportReason.EmptyDescription));
  }

  if (addedBy === '') f.rejections.push(finding(ImportReason.MissingAuditUser, CsvColumn.AddedBy));
  if (modifiedBy === '') {
    f.rejections.push(finding(ImportReason.MissingAuditUser, CsvColumn.ModifiedBy));
  }

  const sourceId = Patterns.NumericId.test(id) ? Number(id) : null;
  if (sourceId === null && !unmapped(ImportField.SourceId)) {
    f.observations.push(finding(ImportReason.NonNumericSourceId, id));
  }

  const outcome = f.outcome();
  const row: CatalogRow | null =
    outcome === ImportOutcome.Rejected || !dateAdded || !updatedDate
      ? null
      : {
          sourceId,
          upcDescription: description === '' ? null : description,
          upcCode: upc,
          categoryCode: category,
          subCategoryCode: sub,
          dateAdded,
          updatedDate,
          addedBy,
          modifiedBy,
        };
  return { ...base, outcome, reasons: f.reasons(), row };
}
