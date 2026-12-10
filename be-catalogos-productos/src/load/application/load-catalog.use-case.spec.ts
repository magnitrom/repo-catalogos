import { resolve } from 'node:path';
import { ImportLimits } from '../../common/constants';
import {
  ImportOutcome,
  ImportReason,
  ImportSource,
  ImportStatus,
  Permission,
  PersistenceStatus,
  Role,
} from '../../common/enums';
import { CsvCatalogSource } from '../infrastructure/csv-catalog-source';
import { ImportEngine } from './import-engine';
import { ImportProgressTracker } from './import-progress';
import {
  fakeHasher,
  fixedClock,
  InMemoryImportRegistry,
  InMemoryLoadRepository,
  InMemoryReport,
} from './imports.test-doubles';
import { LoadCatalog } from './load-catalog.use-case';

const REAL_CSV = resolve(__dirname, '../../../../data/productos.csv');

function build() {
  const registry = new InMemoryImportRegistry();
  const repo = new InMemoryLoadRepository(registry);
  const report = new InMemoryReport();
  const engine = new ImportEngine(repo, fakeHasher, fixedClock, new ImportProgressTracker());
  const useCase = new LoadCatalog(
    new CsvCatalogSource(REAL_CSV),
    engine,
    registry,
    report,
    fixedClock,
  );
  return { repo, report, registry, useCase };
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
    expect(dup2?.reasons[0]?.code).toBe(ImportReason.ExactDuplicate);
    expect(dup2?.reasons[0]?.message).toMatch(/línea 3/);
    expect(dup2?.persistence).toBeNull();
    const dup101 = rejected.find((r) => r.sourceId === '101');
    expect(dup101?.reasons[0]?.code).toBe(ImportReason.DuplicateUpcCode);
    expect(dup101?.reasons[0]?.message).toMatch(/línea 10/);
  });

  it('acepta con observación un Id de origen repetido con UPC distinto (segundo Id 50)', async () => {
    const { useCase, report } = build();
    await useCase.execute();
    const second50 = report.last!.rows.filter((r) => r.sourceId === '50')[1];
    expect(second50?.outcome).toBe(ImportOutcome.AcceptedWithObservations);
    expect(second50?.reasons[0]?.code).toBe(ImportReason.RepeatedSourceId);
    expect(second50?.persistence).toBe(PersistenceStatus.Inserted);
  });

  it('siembra roles, permisos y los dos usuarios del enunciado con contraseña hasheada', async () => {
    const { useCase, repo } = build();
    const summary = await useCase.execute();
    expect(summary.usersInserted).toEqual(['admin@prueba.local', 'manager@prueba.local']);
    expect(repo.users.get('admin@prueba.local')).toBe('hash:Admin123!');
    expect(repo.lastData?.roles.map((r) => r.code)).toEqual([Role.Admin, Role.Manager]);
    expect(repo.lastData?.permissions).toHaveLength(Object.values(Permission).length);
  });

  it('solo admin recibe sus permisos en cada carga; los demás roles, solo al crearse', async () => {
    const { useCase, repo } = build();
    await useCase.execute();
    const admin = repo.lastData?.roles.find((r) => r.code === (Role.Admin as string));
    expect(admin).toMatchObject({ grantOnEveryLoad: true });
    expect(admin?.permissions).toEqual(Object.values(Permission));
    expect(repo.lastData?.roles.filter((r) => r.grantOnEveryLoad).map((r) => r.code)).toEqual([
      Role.Admin,
    ]);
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
      [ImportReason.ColumnCount]: 1,
      [ImportReason.CategoryContradiction]: 1,
      [ImportReason.InvalidDate]: 1,
      [ImportReason.ExactDuplicate]: 1,
      [ImportReason.MissingSubCategory]: 1,
      [ImportReason.DuplicateUpcCode]: 1,
      [ImportReason.InvalidUpcCode]: 3,
    });
  });

  it('queda en el histórico como carga de consola terminada, con el mapeo de referencia', async () => {
    const { useCase, registry } = build();
    await useCase.execute();
    const recorded = await registry.find(1);
    expect(recorded).toMatchObject({
      fileName: 'productos.csv',
      source: ImportSource.Cli,
      uploadedBy: ImportLimits.CliUploader,
      status: ImportStatus.Completed,
      totalRows: 120,
      products: { valid: 111, inserted: 111, existing: 0 },
    });
    expect(recorded?.fileSize).toBeGreaterThan(0);
    expect(recorded?.mapping.upcCode).toBe('UpcCode');
    expect(registry.rowsOf.get(1)).toHaveLength(120);
  });

  it('si la persistencia falla, la carga queda fallida y el error sigue', async () => {
    const { useCase, repo, registry } = build();
    repo.failWith = new Error('se cayó la base');
    await expect(useCase.execute()).rejects.toThrow('se cayó la base');
    expect((await registry.find(1))?.status).toBe(ImportStatus.Failed);
  });
});
