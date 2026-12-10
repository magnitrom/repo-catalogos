import { ImportOutcome, ImportReason, PersistenceStatus } from '@/common/enums';
import { translate } from '@/common/i18n/translator';
import { parseCsv } from '../../domain/csv';
import type { CsvDelimiter } from '../../domain/csv';
import { outcomeOf } from '../../domain/import-batch';
import type { ImportFinding, ImportRequest, ImportRow } from '../../domain/import-batch';
import { IMPORT_FIELDS, mappedValue } from '../../domain/import-field';
import type { ImportFieldKey } from '../../domain/import-field';

const UPC = /^\d{12}$/;
const CATEGORY = /^[A-Z]{3}$/;
const SUBCATEGORY = /^[A-Z]{3}-[A-Z]{3}$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const DAY_FIRST = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;
const DIGITS = /^\d+$/;

const header = (key: ImportFieldKey) => IMPORT_FIELDS.find((f) => f.key === key)?.header ?? key;

/** Fecha ISO que existe (no 30 de febrero) o `dd/mm/yyyy HH:mm` que se convierte asumiendo UTC. */
function parseDate(value: string): { iso: string; converted: boolean } | null {
  if (ISO_UTC.test(value)) {
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 19) === value.slice(0, 19)
      ? { iso: value, converted: false }
      : null;
  }
  const match = DAY_FIRST.exec(value);
  if (!match) return null;
  const [, dd, mm, yyyy, hh, min] = match;
  const iso = `${yyyy}-${mm}-${dd}T${hh}:${min}:00Z`;
  return parseDate(iso) ? { iso, converted: true } : null;
}

/**
 * Imita la política de importación de la API (ADR-016/017) para que la maquetación muestre un
 * resumen creíble con cualquier archivo. Es un reemplazo temporal: cuando exista `POST /imports`,
 * las reglas las aplica solo el servidor y este archivo se borra.
 */
export function evaluateFile(request: ImportRequest, existingUpcs: Set<string>): ImportRow[] {
  const [, ...rows] = parseCsv(request.text, request.delimiter as CsvDelimiter);
  const seenRaw = new Map<string, number>();
  const seenUpc = new Map<string, number>();
  const seenId = new Map<string, number>();

  return rows.map((cells, index): ImportRow => {
    const line = index + 2;
    const findings: ImportFinding[] = [];
    const add = (code: ImportReason, values?: Record<string, string | number>) =>
      findings.push({ code, message: translate(`mockApi.import.${code}`, values) });
    const sourceIdCell = mappedValue(cells, request.mapping, 'sourceId') ?? '';
    const rejected = (): ImportRow => ({
      line,
      sourceId: sourceIdCell.trim(),
      outcome: ImportOutcome.Rejected,
      reasons: findings,
      original: cells,
      normalized: null,
      persistence: null,
    });

    if (cells.length !== request.headers.length) {
      add(ImportReason.ColumnCount, { expected: request.headers.length, actual: cells.length });
      return rejected();
    }
    const raw = cells.join('\u0000');
    const twin = seenRaw.get(raw);
    if (twin !== undefined) {
      add(ImportReason.ExactDuplicate, { line: twin });
      return rejected();
    }
    seenRaw.set(raw, line);

    const cell = (key: ImportFieldKey) => mappedValue(cells, request.mapping, key) ?? '';
    const spaced = IMPORT_FIELDS.filter((f) => cell(f.key) !== cell(f.key).trim());
    if (spaced.length > 0) {
      add(ImportReason.TrimmedSpaces, { fields: spaced.map((f) => f.header).join(', ') });
    }
    const value = (key: ImportFieldKey) => cell(key).trim();

    let category = value('categoryCode');
    let subcategory = value('subCategoryCode');
    if (category !== category.toUpperCase() || subcategory !== subcategory.toUpperCase()) {
      add(ImportReason.UppercasedCodes);
      category = category.toUpperCase();
      subcategory = subcategory.toUpperCase();
    }

    const upc = value('upcCode');
    if (!UPC.test(upc)) add(ImportReason.InvalidUpcCode, { value: upc });

    if (!subcategory) add(ImportReason.MissingSubCategory);
    else if (!SUBCATEGORY.test(subcategory)) {
      add(ImportReason.InvalidSubCategoryFormat, { value: subcategory });
    } else {
      const prefix = subcategory.slice(0, 3);
      if (!category) {
        add(ImportReason.CategoryDeduced, { category: prefix, subcategory });
        category = prefix;
      } else if (!CATEGORY.test(category)) {
        add(ImportReason.InvalidCategoryFormat, { value: category });
      } else if (category !== prefix) {
        add(ImportReason.CategoryContradiction, { subcategory, prefix, category });
      }
    }

    const dates = (['dateAdded', 'updatedDate'] as const).map((key) => {
      const text = value(key);
      const parsed = parseDate(text);
      if (!parsed) add(ImportReason.InvalidDate, { field: header(key), value: text });
      else if (parsed.converted) {
        add(ImportReason.DateConverted, { field: header(key), from: text, to: parsed.iso });
      }
      return parsed?.iso ?? null;
    });
    const [added, updated] = dates;
    if (added && updated && Date.parse(updated) < Date.parse(added)) {
      add(ImportReason.UpdatedBeforeAdded);
    }

    const description = value('upcDescription');
    if (!description) add(ImportReason.EmptyDescription);
    for (const key of ['addedBy', 'modifiedBy'] as const) {
      if (!value(key)) add(ImportReason.MissingAuditUser, { field: header(key) });
    }
    const sourceId = value('sourceId');
    if (sourceId && !DIGITS.test(sourceId))
      add(ImportReason.NonNumericSourceId, { value: sourceId });

    if (outcomeOf(findings.map((f) => f.code)) !== ImportOutcome.Rejected) {
      const firstUpc = seenUpc.get(upc);
      const firstId = sourceId ? seenId.get(sourceId) : undefined;
      if (firstUpc !== undefined) add(ImportReason.DuplicateUpcCode, { upc, line: firstUpc });
      else if (firstId !== undefined) {
        add(ImportReason.RepeatedSourceId, { id: sourceId, line: firstId });
      }
    }

    const outcome = outcomeOf(findings.map((f) => f.code));
    if (outcome === ImportOutcome.Rejected) return rejected();

    seenUpc.set(upc, line);
    if (sourceId) seenId.set(sourceId, line);
    const persistence = existingUpcs.has(upc)
      ? PersistenceStatus.Existing
      : PersistenceStatus.Inserted;
    existingUpcs.add(upc);

    return {
      line,
      sourceId,
      outcome,
      reasons: findings,
      original: cells,
      normalized: {
        sourceId: DIGITS.test(sourceId) ? Number(sourceId) : sourceId || null,
        upcDescription: description || null,
        upcCode: upc,
        categoryCode: category,
        subCategoryCode: subcategory,
        dateAdded: added ?? null,
        updatedDate: updated ?? null,
        addedBy: value('addedBy'),
        modifiedBy: value('modifiedBy'),
      },
      persistence,
    };
  });
}
