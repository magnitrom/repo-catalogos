import { MediaType, UiTiming } from '@/common/constants';
import {
  HttpStatus,
  ImportOutcome,
  ImportSource,
  ImportStatus,
  PersistenceStatus,
} from '@/common/enums';
import { translate } from '@/common/i18n/translator';
import { delay, nowIsoUtc } from '@/common/utils';
import { PRODUCTS_SEED } from '@/core/products/infrastructure/mock/products.seed';
import { queryTable } from '@/core/shared/domain/table-query';
import type { Page } from '@/core/shared/domain/table-query';
import { mockApiError } from '@/core/shared/infrastructure/mock-error';
import type { ImportsGateway } from '../../application/imports.gateway';
import { IMPORT_HISTORY_RULES, IMPORT_ROW_RULES, rowPassesFilter } from '../../domain/import-batch';
import type {
  ImportBatch,
  ImportHistoryQuery,
  ImportProgress,
  ImportReportFile,
  ImportRequest,
  ImportRow,
  ImportRowQuery,
  ImportSummary,
  OutcomeCounts,
} from '../../domain/import-batch';
import { IMPORT_FIELDS } from '../../domain/import-field';
import { evaluateFile } from './mock-evaluator';
import { IMPORT_HISTORY_SEED, REFERENCE_HEADERS } from './imports.seed';
import type { SeedBatch } from './imports.seed';

/** Lo que guarda la maquetación por carga: la ficha, las filas y cuándo termina de procesarse. */
interface Record_ {
  summary: ImportSummary;
  rows: ImportRow[];
  /** Instante (ms) en que una carga en proceso pasa a completada. */
  readyAt: number;
}

const ROW_MS = 18;
const MIN_PROCESSING_MS = 2200;
const MAX_PROCESSING_MS = 5000;
const BYTES_PER_ROW = 92;

const plusSeconds = (iso: string, seconds: number) =>
  new Date(Date.parse(iso) + seconds * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');

/** Lo que el servidor calcularía al terminar: cuentas por resultado, productos y catálogo. */
function summarize(rows: ImportRow[]) {
  const outcomes: OutcomeCounts = {
    [ImportOutcome.Accepted]: 0,
    [ImportOutcome.Normalized]: 0,
    [ImportOutcome.AcceptedWithObservations]: 0,
    [ImportOutcome.Rejected]: 0,
  };
  const categories = new Set<string>();
  const subCategories = new Set<string>();
  const rejectedByReason: ImportSummary['rejectedByReason'] = {};
  let inserted = 0;
  let existing = 0;

  for (const row of rows) {
    outcomes[row.outcome] += 1;
    if (row.outcome === ImportOutcome.Rejected) {
      const main = row.reasons.find((r) => r.code)?.code;
      if (main) rejectedByReason[main] = (rejectedByReason[main] ?? 0) + 1;
      continue;
    }
    if (row.persistence === PersistenceStatus.Inserted) inserted += 1;
    else existing += 1;
    const values = row.normalized;
    if (!values) continue;
    categories.add(String(values.categoryCode));
    subCategories.add(String(values.subCategoryCode));
  }
  return {
    outcomes,
    products: { valid: inserted + existing, inserted, existing },
    categories: categories.size,
    subCategories: subCategories.size,
    // Los usuarios de prueba que siembra la carga, no los de auditoría (contrato 1.4): en una base
    // ya cargada no se crea ninguno.
    usersInserted: [] as string[],
    rejectedByReason,
  };
}

const EMPTY_OUTCOMES: OutcomeCounts = summarize([]).outcomes;

/** La ficha del histórico: lo que devolvería `GET /imports`, sin el detalle del resumen. */
function toBatch(s: ImportSummary): ImportBatch {
  return {
    id: s.id,
    fileName: s.fileName,
    fileSize: s.fileSize,
    source: s.source,
    uploadedBy: s.uploadedBy,
    startedAt: s.startedAt,
    finishedAt: s.finishedAt,
    status: s.status,
    totalRows: s.totalRows,
    outcomes: { ...s.outcomes },
    products: { ...s.products },
    failure: s.failure,
  };
}

const referenceMapping = () =>
  Object.fromEntries(IMPORT_FIELDS.map((f) => [f.key, f.header])) as ImportSummary['mapping'];

/**
 * Carga masiva de maquetación mientras la API no publique `/imports` (contrato 1.4, SOL-002).
 * Guarda las cargas en memoria durante la visita; una carga nueva se procesa unos segundos para
 * mostrar el avance y, como la API, no admite otra mientras tanto (409).
 */
export class MockImportsGateway implements ImportsGateway {
  private readonly records = new Map<number, Record_>();
  private readonly upcs = new Set(PRODUCTS_SEED.map((p) => p.upcCode));

  constructor() {
    for (const seed of IMPORT_HISTORY_SEED) this.records.set(seed.id, this.fromSeed(seed));
  }

  async history(query: ImportHistoryQuery): Promise<Page<ImportBatch>> {
    await delay(UiTiming.MockLatencyMs);
    const batches = [...this.records.values()]
      .map((r) => toBatch(this.settle(r).summary))
      .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
    return queryTable(batches, query, IMPORT_HISTORY_RULES);
  }

  async summary(id: number): Promise<ImportSummary> {
    await delay(UiTiming.MockLatencyMs);
    return structuredClone(this.settle(this.find(id)).summary);
  }

  async rows(id: number, query: ImportRowQuery): Promise<Page<ImportRow>> {
    await delay(UiTiming.MockLatencyMs);
    const record = this.settle(this.find(id));
    if (record.summary.status === ImportStatus.Processing) {
      return { items: [], total: 0, page: 1, pageSize: query.pageSize };
    }
    const rows = record.rows.filter((row) => rowPassesFilter(row, query.filter));
    return structuredClone(queryTable(rows, query, IMPORT_ROW_RULES));
  }

  async start(request: ImportRequest): Promise<ImportBatch> {
    await delay(UiTiming.MockLatencyMs * 2);
    // Como la API: una sola carga en proceso a la vez (índice único parcial, 409).
    const busy = [...this.records.values()].some(
      (r) => this.settle(r).summary.status === ImportStatus.Processing,
    );
    if (busy) {
      throw mockApiError(
        HttpStatus.Conflict,
        translate('mockApi.conflict'),
        translate('mockApi.importBusy'),
      );
    }
    const id = Math.max(0, ...this.records.keys()) + 1;
    const rows = evaluateFile(request, this.upcs);
    const processing = Math.min(
      MAX_PROCESSING_MS,
      Math.max(MIN_PROCESSING_MS, rows.length * ROW_MS),
    );
    const mapping = Object.fromEntries(
      IMPORT_FIELDS.map((f) => {
        const column = request.mapping[f.key];
        return [f.key, column === null ? null : (request.headers[column] ?? null)];
      }),
    ) as ImportSummary['mapping'];
    const summary: ImportSummary = {
      id,
      fileName: request.fileName,
      fileSize: request.fileSize,
      source: ImportSource.Web,
      uploadedBy: translate('mockApi.actor'),
      startedAt: nowIsoUtc(),
      finishedAt: null,
      status: ImportStatus.Processing,
      totalRows: rows.length,
      failure: null,
      mapping,
      headers: request.headers,
      ...summarize([]),
      outcomes: { ...EMPTY_OUTCOMES },
    };
    this.records.set(id, { summary, rows, readyAt: Date.now() + processing });
    return toBatch(summary);
  }

  async progress(id: number): Promise<ImportProgress> {
    await delay(UiTiming.MockLatencyMs);
    const record = this.settle(this.find(id));
    const { status, totalRows, startedAt } = record.summary;
    if (status !== ImportStatus.Processing) return { status, processedRows: totalRows, totalRows };
    const total = record.readyAt - Date.parse(startedAt);
    const elapsed = Date.now() - Date.parse(startedAt);
    const share = Math.min(0.97, Math.max(0, elapsed / total));
    return { status, processedRows: Math.floor(totalRows * share), totalRows };
  }

  async report(id: number): Promise<ImportReportFile> {
    await delay(UiTiming.MockLatencyMs);
    const { summary, rows } = this.settle(this.find(id));
    // Misma forma que el reporte de la CLI (`LoadReportData`), con el mapeo usado.
    const data = {
      generatedAt: summary.finishedAt,
      fileName: summary.fileName,
      mapping: summary.mapping,
      summary: {
        totalRows: summary.totalRows,
        outcomes: summary.outcomes,
        categories: summary.categories,
        subCategories: summary.subCategories,
        products: summary.products,
        usersInserted: summary.usersInserted,
        rejectedByReason: summary.rejectedByReason,
      },
      rows,
    };
    return {
      fileName: `carga-${id}-reporte.json`,
      mediaType: MediaType.Json,
      content: JSON.stringify(data, null, 2),
    };
  }

  /** Una carga en proceso cuyo tiempo ya pasó queda completada con su resumen. */
  private settle(record: Record_): Record_ {
    const { summary } = record;
    if (summary.status !== ImportStatus.Processing || Date.now() < record.readyAt) return record;
    Object.assign(summary, summarize(record.rows), {
      status: ImportStatus.Completed,
      finishedAt: nowIsoUtc(),
    });
    return record;
  }

  private find(id: number): Record_ {
    const record = this.records.get(id);
    if (!record) {
      throw mockApiError(
        HttpStatus.NotFound,
        translate('mockApi.notFound'),
        translate('mockApi.importNotFound', { id }),
      );
    }
    return record;
  }

  private fromSeed(seed: SeedBatch): Record_ {
    const done = seed.status === ImportStatus.Failed;
    const totals = { ...summarize(seed.rows), usersInserted: seed.usersInserted ?? [] };
    const summary: ImportSummary = {
      id: seed.id,
      fileName: seed.fileName,
      fileSize: Math.max(1, seed.rows.length) * BYTES_PER_ROW,
      source: seed.source,
      uploadedBy: seed.uploadedBy,
      startedAt: seed.startedAt,
      finishedAt: plusSeconds(seed.startedAt, seed.seconds),
      status: seed.status,
      totalRows: seed.rows.length,
      failure: done && seed.failure ? translate(`mockApi.importFailure.${seed.failure}`) : null,
      mapping: referenceMapping(),
      headers: REFERENCE_HEADERS,
      ...totals,
    };
    return { summary, rows: seed.rows, readyAt: 0 };
  }
}
