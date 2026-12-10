import type { Clock } from '../../common/application/clock.port';
import type { Page } from '../../common/domain/page';
import { ImportOutcome, ImportStatus } from '../../common/enums';
import type { PasswordHasher } from '../../auth/application/password-hasher.port';
import { ImportInProgressError } from '../domain/imports.errors';
import type { ImportCard, ImportDetail, ImportRegistry, NewImport } from './import-registry.port';
import type { ApplyResult, ImportRecord, LoadData, LoadRepository } from './load-repository.port';
import type { LoadReport, LoadReportData, ReportRow } from './load-report.port';

/** Repositorio en memoria: inserta por clave natural y cierra la carga como la transacción real. */
export class InMemoryLoadRepository implements LoadRepository {
  readonly upcCodes = new Set<string>();
  readonly users = new Map<string, string>();
  lastData: LoadData | null = null;
  failWith: Error | null = null;

  constructor(private readonly registry?: InMemoryImportRegistry) {}

  apply(data: LoadData, record: ImportRecord): Promise<ApplyResult> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.lastData = data;
    const insertedUpcCodes = data.products
      .map((p) => p.upcCode)
      .filter((u) => !this.upcCodes.has(u));
    insertedUpcCodes.forEach((u) => this.upcCodes.add(u));
    const insertedUsers = data.users.map((u) => u.username).filter((u) => !this.users.has(u));
    data.users.forEach(
      (u) => !this.users.has(u.username) && this.users.set(u.username, u.passwordHash),
    );
    const result = { insertedUpcCodes, insertedUsers };
    this.registry?.complete(record.importId, record.complete(result));
    return Promise.resolve(result);
  }
}

const zeroOutcomes = () =>
  Object.fromEntries(Object.values(ImportOutcome).map((o) => [o, 0])) as Record<
    ImportOutcome,
    number
  >;

/** Histórico en memoria con la regla de una sola carga en proceso. */
export class InMemoryImportRegistry implements ImportRegistry {
  readonly imports = new Map<number, ImportDetail>();
  readonly rowsOf = new Map<number, ReportRow[]>();
  private nextId = 1;

  start(data: NewImport): Promise<ImportCard> {
    if ([...this.imports.values()].some((i) => i.status === ImportStatus.Processing)) {
      return Promise.reject(new ImportInProgressError());
    }
    const detail: ImportDetail = {
      ...data,
      id: this.nextId++,
      finishedAt: null,
      status: ImportStatus.Processing,
      outcomes: zeroOutcomes(),
      products: { valid: 0, inserted: 0, existing: 0 },
      failure: null,
      categories: 0,
      subCategories: 0,
      usersInserted: [],
      rejectedByReason: {},
    };
    this.imports.set(detail.id, detail);
    return Promise.resolve(detail);
  }

  complete(id: number, c: ReturnType<ImportRecord['complete']>): void {
    const found = this.imports.get(id)!;
    this.imports.set(id, {
      ...found,
      ...c.summary,
      status: ImportStatus.Completed,
      finishedAt: c.finishedAt,
    });
    this.rowsOf.set(id, c.rows);
  }

  fail(id: number, failure: string, finishedAt: Date): Promise<void> {
    const found = this.imports.get(id);
    if (found?.status === ImportStatus.Processing) {
      this.imports.set(id, { ...found, status: ImportStatus.Failed, failure, finishedAt });
    }
    return Promise.resolve();
  }

  failInterrupted(failure: string, finishedAt: Date): Promise<number> {
    const stale = [...this.imports.values()].filter((i) => i.status === ImportStatus.Processing);
    stale.forEach((i) => void this.fail(i.id, failure, finishedAt));
    return Promise.resolve(stale.length);
  }

  list(): Promise<Page<ImportCard>> {
    const items = [...this.imports.values()];
    return Promise.resolve({ items, total: items.length, page: 1, pageSize: items.length });
  }

  find(id: number): Promise<ImportDetail | null> {
    return Promise.resolve(this.imports.get(id) ?? null);
  }

  statusOf(id: number) {
    const found = this.imports.get(id);
    return Promise.resolve(found ? { status: found.status, totalRows: found.totalRows } : null);
  }

  rows(id: number): Promise<Page<ReportRow>> {
    const items = this.rowsOf.get(id) ?? [];
    return Promise.resolve({ items, total: items.length, page: 1, pageSize: items.length });
  }

  allRows(id: number): Promise<ReportRow[]> {
    return Promise.resolve(this.rowsOf.get(id) ?? []);
  }
}

export class InMemoryReport implements LoadReport {
  last: LoadReportData | null = null;

  write(report: LoadReportData): Promise<string> {
    this.last = report;
    return Promise.resolve('reports/memoria.json');
  }
}

export const fakeHasher: PasswordHasher = {
  hash: (p) => Promise.resolve(`hash:${p}`),
  verify: (p, h) => Promise.resolve(h === `hash:${p}`),
};

export const fixedClock: Clock = { now: () => new Date('2026-12-09T12:00:00Z') };
