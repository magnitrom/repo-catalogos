import { resolve } from 'node:path';
import type { Clock } from '../../common/application/clock.port';
import type { PasswordHasher } from '../../auth/application/password-hasher.port';
import { CsvCatalogSource } from '../infrastructure/csv-catalog-source';
import { ImportOutcome } from '../domain/import-policy';
import type { ApplyResult, LoadData, LoadRepository } from './load-repository.port';
import type { LoadReport, LoadReportData } from './load-report.port';
import { LoadCatalog } from './load-catalog.use-case';

const REAL_CSV = resolve(__dirname, '../../../../data/productos.csv');

class InMemoryLoadRepository implements LoadRepository {
  readonly upcCodes = new Set<string>();
  readonly users = new Map<string, string>();
  lastData: LoadData | null = null;

  apply(data: LoadData): Promise<ApplyResult> {
    this.lastData = data;
    const insertedUpcCodes = data.products
      .map((p) => p.upcCode)
      .filter((u) => !this.upcCodes.has(u));
    insertedUpcCodes.forEach((u) => this.upcCodes.add(u));
    const insertedUsers = data.users.map((u) => u.username).filter((u) => !this.users.has(u));
    data.users.forEach(
      (u) => !this.users.has(u.username) && this.users.set(u.username, u.passwordHash),
    );
    return Promise.resolve({ insertedUpcCodes, insertedUsers });
  }
}

class InMemoryReport implements LoadReport {
  last: LoadReportData | null = null;
  write(report: LoadReportData): Promise<string> {
    this.last = report;
    return Promise.resolve('reports/memoria.json');
  }
}

const hasher: PasswordHasher = {
  hash: (p) => Promise.resolve(`hash:${p}`),
  verify: (p, h) => Promise.resolve(h === `hash:${p}`),
};
const clock: Clock = { now: () => new Date('2026-12-09T12:00:00Z') };

function build() {
  const repo = new InMemoryLoadRepository();
  const report = new InMemoryReport();
  const useCase = new LoadCatalog(new CsvCatalogSource(REAL_CSV), repo, report, hasher, clock);
  return { repo, report, useCase };
}

describe('LoadCatalog con el CSV entregado', () => {
  it('clasifica las 120 filas según la política de importación', async () => {
    const { useCase } = build();
    const summary = await useCase.execute();
    expect(summary.totalRows).toBe(120);
    expect(summary.outcomes).toEqual({
      [ImportOutcome.Accepted]: 104,
      [ImportOutcome.Normalized]: 3,
      [ImportOutcome.AcceptedWithObservations]: 4,
      [ImportOutcome.Rejected]: 9,
    });
    expect(summary.categories).toBe(5);
    expect(summary.subCategories).toBe(17);
    expect(summary.products).toEqual({ valid: 111, inserted: 111, existing: 0 });
  });

  it('rechaza el duplicado exacto (Id 2) y el UPC repetido (Id 101) citando la primera aparición', async () => {
    const { useCase, report } = build();
    await useCase.execute();
    const rejected = report.last!.rows.filter((r) => r.outcome === ImportOutcome.Rejected);
    expect(rejected.map((r) => r.sourceId).sort()).toEqual(
      ['101', '103', '104', '105', '112', '114', '115', '118', '2'].sort(),
    );
    const dup2 = rejected.find((r) => r.sourceId === '2');
    expect(dup2?.reasons.join()).toMatch(/Duplicado exacto.*línea 3/);
    const dup101 = rejected.find((r) => r.sourceId === '101');
    expect(dup101?.reasons.join()).toMatch(/UpcCode duplicado.*línea 10/);
  });

  it('acepta con observación un Id de origen repetido con UPC distinto (segundo Id 50)', async () => {
    const { useCase, report } = build();
    await useCase.execute();
    const second50 = report.last!.rows.filter((r) => r.sourceId === '50')[1];
    expect(second50?.outcome).toBe(ImportOutcome.AcceptedWithObservations);
    expect(second50?.reasons.join()).toMatch(/Id de origen 50 repetido/);
  });

  it('siembra roles, permisos y los dos usuarios del enunciado con contraseña hasheada', async () => {
    const { useCase, repo } = build();
    const summary = await useCase.execute();
    expect(summary.usersInserted).toEqual(['admin@prueba.local', 'manager@prueba.local']);
    expect(repo.users.get('admin@prueba.local')).toBe('hash:Admin123!');
    expect(repo.lastData?.roles.map((r) => r.code)).toEqual(['admin', 'manager']);
    expect(repo.lastData?.permissions).toHaveLength(6);
  });

  it('es idempotente: la segunda ejecución da los mismos resultados y no inserta nada', async () => {
    const { useCase } = build();
    const first = await useCase.execute();
    const second = await useCase.execute();
    expect(second.outcomes).toEqual(first.outcomes);
    expect(second.products).toEqual({ valid: 111, inserted: 0, existing: 111 });
    expect(second.usersInserted).toEqual([]);
  });

  it('cuenta los rechazos por motivo', async () => {
    const { useCase } = build();
    const summary = await useCase.execute();
    expect(summary.rejectedByReason).toEqual({
      'Cantidad de columnas inválida': 1,
      Contradicción: 1,
      'DateAdded inválida': 1,
      'Duplicado exacto': 1,
      'SubCategoryCode vacío': 1,
      'UpcCode duplicado': 1,
      'UpcCode inválido': 3,
    });
  });
});
