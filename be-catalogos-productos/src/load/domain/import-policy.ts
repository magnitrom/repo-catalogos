import { parseIsoUtc, toIsoUtc, utcDate } from '../../common/domain/iso-date';
import { UpcCode } from '../../products/domain/upc-code';

/**
 * Política de importación (ADR-017). Principio: no inventar información, no perder registros en
 * silencio y no comprometer la integridad de la base. Cada fila termina en un solo resultado.
 */
export enum ImportOutcome {
  Accepted = 'accepted',
  Normalized = 'normalized',
  AcceptedWithObservations = 'accepted_with_observations',
  Rejected = 'rejected',
}

export const CSV_HEADER = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

/** Fila tal como sale del archivo, con su número de línea real. */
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
  /** Motivos en lenguaje de negocio: rechazos, observaciones y normalizaciones. */
  reasons: string[];
  original: string[];
  row: CatalogRow | null;
}

const CATEGORY_PATTERN = /^[A-Z0-9]+$/;
const SUB_CATEGORY_PATTERN = /^[A-Z0-9]+-[A-Z0-9]+$/;
const DAY_FIRST = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})(?::(\d{2}))?$/;

/** Acumula los hallazgos de una fila y decide el resultado por precedencia. */
class Findings {
  readonly rejections: string[] = [];
  readonly observations: string[] = [];
  readonly normalizations: string[] = [];

  outcome(): ImportOutcome {
    if (this.rejections.length > 0) return ImportOutcome.Rejected;
    if (this.observations.length > 0) return ImportOutcome.AcceptedWithObservations;
    if (this.normalizations.length > 0) return ImportOutcome.Normalized;
    return ImportOutcome.Accepted;
  }

  reasons(): string[] {
    return [...this.rejections, ...this.observations, ...this.normalizations];
  }
}

function parseDate(name: string, value: string, f: Findings): Date | null {
  const iso = parseIsoUtc(value);
  if (iso) return iso;
  const m = DAY_FIRST.exec(value);
  if (m) {
    const [d, mo, y, h, mi] = m.slice(1, 6).map(Number) as [number, number, number, number, number];
    const date = utcDate(y, mo, d, h, mi, Number(m[6] ?? 0));
    if (date) {
      f.normalizations.push(
        `${name} convertida de "${value}" a "${toIsoUtc(date)}" (se asume UTC, como el resto del archivo)`,
      );
      return date;
    }
  }
  f.rejections.push(`${name} inválida: "${value}" no es una fecha UTC ISO 8601 existente`);
  return null;
}

/**
 * Evalúa una fila con las reglas 1 a 9 del diseño (ia/planes/004, sección 6). Los duplicados entre
 * filas (reglas 10 y 11) dependen del resto del archivo y los resuelve el caso de uso.
 */
export function evaluateRow(raw: RawRow): RowEvaluation {
  const f = new Findings();
  const base = { line: raw.line, sourceId: (raw.fields[0] ?? '').trim(), original: raw.fields };

  // Regla 1: columnas. Una coma sin comillas desplaza todo; no se adivina qué columna sobra.
  if (raw.fields.length !== CSV_HEADER.length) {
    f.rejections.push(
      `Cantidad de columnas inválida: se esperaban ${CSV_HEADER.length} y hay ${raw.fields.length} (columnas desplazadas)`,
    );
    return { ...base, outcome: f.outcome(), reasons: f.reasons(), row: null };
  }

  // Regla 2: espacios al borde.
  const trimmed = raw.fields.map((v) => v.trim());
  const spaced = CSV_HEADER.filter((_, i) => trimmed[i] !== raw.fields[i]);
  if (spaced.length > 0)
    f.normalizations.push(`Se quitaron espacios al borde en: ${spaced.join(', ')}`);

  const [id, description, upc, categoryIn, subIn, addedIn, updatedIn, addedBy, modifiedBy] =
    trimmed as [string, string, string, string, string, string, string, string, string];

  // Regla 3: códigos en mayúsculas.
  let category = categoryIn.toUpperCase();
  const sub = subIn.toUpperCase();
  if (category !== categoryIn || sub !== subIn) {
    f.normalizations.push('Códigos de categoría y subcategoría convertidos a mayúsculas');
  }

  // Regla 4: UPC. No se completan ceros: en este archivo hacerlo crearía un duplicado.
  if (!UpcCode.isValid(upc)) {
    f.rejections.push(`UpcCode inválido "${upc}": debe tener exactamente 12 dígitos`);
  }

  // Regla 5: subcategoría obligatoria; categoría deducible de su prefijo.
  if (sub === '') {
    f.rejections.push('SubCategoryCode vacío: es obligatorio');
  } else if (!SUB_CATEGORY_PATTERN.test(sub)) {
    f.rejections.push(`SubCategoryCode con formato inválido "${sub}": se espera CATEGORIA-SUB`);
  } else {
    const prefix = sub.split('-')[0] ?? '';
    if (category === '') {
      category = prefix;
      f.observations.push(`CategoryCode vacío: se dedujo "${prefix}" de la subcategoría "${sub}"`);
    } else if (!CATEGORY_PATTERN.test(category)) {
      f.rejections.push(`CategoryCode con formato inválido "${category}"`);
    } else if (prefix !== category) {
      // Regla 6: dos datos presentes que se contradicen; elegir uno sería inventar.
      f.rejections.push(
        `Contradicción: la subcategoría "${sub}" pertenece a "${prefix}", no a "${category}"`,
      );
    }
  }

  // Regla 7: fechas.
  const dateAdded = parseDate('DateAdded', addedIn, f);
  const updatedDate = parseDate('UpdatedDate', updatedIn, f);

  // Regla 8: incoherencia temporal; se conserva el dato original.
  if (dateAdded && updatedDate && updatedDate < dateAdded) {
    f.observations.push('UpdatedDate es anterior a DateAdded; se conservan las fechas originales');
  }

  // Regla 9: descripción opcional.
  if (description === '') f.observations.push('UpcDescription vacía: se guarda como nula');

  if (addedBy === '') f.rejections.push('AddedBy vacío: es obligatorio');
  if (modifiedBy === '') f.rejections.push('ModifiedBy vacío: es obligatorio');

  const sourceId = /^\d+$/.test(id) ? Number(id) : null;
  if (sourceId === null) f.observations.push(`Id de origen no numérico "${id}": se guarda nulo`);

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
