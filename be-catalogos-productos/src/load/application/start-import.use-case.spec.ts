import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ImportLimits } from '../../common/constants';
import { ImportOutcome, ImportPart, ImportSource, ImportStatus } from '../../common/enums';
import { InvalidImportFileError, ImportInProgressError } from '../domain/imports.errors';
import { CsvFileReader } from '../infrastructure/csv-file-reader';
import { ImportEngine } from './import-engine';
import { ImportProgressTracker } from './import-progress';
import { ImportQueries } from './import-queries';
import {
  fakeHasher,
  fixedClock,
  InMemoryImportRegistry,
  InMemoryLoadRepository,
} from './imports.test-doubles';
import { StartImport, type StartImportInput } from './start-import.use-case';

const REAL_CSV = readFileSync(resolve(__dirname, '../../../../data/productos.csv'), 'utf8');
const bytes = (text: string) => new TextEncoder().encode(text);
const upload = (text: string, name = 'productos.csv'): StartImportInput['file'] => {
  const content = bytes(text);
  return { name, size: content.length, content };
};

/** El CSV real con las columnas en otro orden y separado por `;` (sin comas dentro de celdas). */
function reorderedSemicolon(): { text: string; mapping: string } {
  const lines = REAL_CSV.trimEnd().split(/\r?\n/);
  const simple = lines.filter((l) => !l.includes('"'));
  const swap = (cells: string[]) => [cells[2], cells[1], cells[0], ...cells.slice(3)];
  return {
    text: simple.map((l) => swap(l.split(',')).join(';')).join('\n'),
    mapping: JSON.stringify({
      upcCode: 0,
      upcDescription: 1,
      sourceId: 2,
      categoryCode: 3,
      subCategoryCode: 4,
      dateAdded: 5,
      updatedDate: 6,
      addedBy: 7,
      modifiedBy: 8,
    }),
  };
}

function build() {
  const registry = new InMemoryImportRegistry();
  const repo = new InMemoryLoadRepository(registry);
  const progress = new ImportProgressTracker();
  const engine = new ImportEngine(repo, fakeHasher, fixedClock, progress);
  const failures: unknown[] = [];
  const useCase = new StartImport(new CsvFileReader(), engine, registry, fixedClock, (_, e) =>
    failures.push(e),
  );
  return {
    registry,
    repo,
    progress,
    useCase,
    failures,
    queries: new ImportQueries(registry, progress),
  };
}

const fieldsOf = async (promise: Promise<unknown>) => {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(InvalidImportFileError);
  return (error as InvalidImportFileError).problems.map((p) => p.field);
};

describe('StartImport', () => {
  it('responde la ficha en proceso y termina con las mismas cifras que la consola', async () => {
    const { useCase, registry } = build();
    const { card, completion } = await useCase.execute({
      file: upload(REAL_CSV),
      uploadedBy: 'admin@prueba.local',
    });
    expect(card).toMatchObject({
      status: ImportStatus.Processing,
      source: ImportSource.Web,
      totalRows: 120,
      uploadedBy: 'admin@prueba.local',
    });
    await completion;
    const done = await registry.find(card.id);
    expect(done?.status).toBe(ImportStatus.Completed);
    expect(done?.outcomes).toEqual({
      [ImportOutcome.Accepted]: 104,
      [ImportOutcome.Normalized]: 3,
      [ImportOutcome.AcceptedWithObservations]: 4,
      [ImportOutcome.Rejected]: 9,
    });
    expect(done?.products).toEqual({ valid: 111, inserted: 111, existing: 0 });
  });

  it('con columnas reordenadas, `;` y su mapeo, da lo mismo que el archivo original', async () => {
    const original = build();
    const plain = REAL_CSV.trimEnd()
      .split(/\r?\n/)
      .filter((l) => !l.includes('"'))
      .join('\n');
    const a = await original.useCase.execute({ file: upload(plain), uploadedBy: 'a' });
    await a.completion;
    const other = build();
    const { text, mapping } = reorderedSemicolon();
    const b = await other.useCase.execute({ file: upload(text), mapping, uploadedBy: 'a' });
    await b.completion;
    const first = await original.registry.find(a.card.id);
    const second = await other.registry.find(b.card.id);
    expect(second?.outcomes).toEqual(first?.outcomes);
    expect(second?.products).toEqual(first?.products);
    expect(second?.mapping.sourceId).toBe('Id');
    expect(second?.headers[0]).toBe('UpcCode');
  });

  it('publica el avance mientras evalúa y lo libera al terminar', async () => {
    const { useCase, progress, queries } = build();
    const many = [
      REAL_CSV.split('\n')[0],
      ...Array.from(
        { length: 1200 },
        (_, i) =>
          `${i + 1},P,${String(100000000000 + i)},BEB,BEB-AGU,2026-01-19T13:52:50Z,2026-01-31T14:36:50Z,a,b`,
      ),
    ].join('\n');
    const { card, completion } = await useCase.execute({ file: upload(many), uploadedBy: 'a' });
    const seen: number[] = [];
    while (progress.get(card.id)) {
      seen.push((await queries.progress(card.id)).processedRows);
      await new Promise((r) => setImmediate(r));
    }
    await completion;
    expect(seen.some((n) => n > 0 && n < 1200)).toBe(true);
    expect(await queries.progress(card.id)).toEqual({
      status: ImportStatus.Completed,
      processedRows: 1200,
      totalRows: 1200,
    });
  });

  it('rechaza una segunda carga mientras otra está en proceso', async () => {
    const { useCase } = build();
    const first = await useCase.execute({ file: upload(REAL_CSV), uploadedBy: 'a' });
    await expect(useCase.execute({ file: upload(REAL_CSV), uploadedBy: 'a' })).rejects.toThrow(
      ImportInProgressError,
    );
    await first.completion;
  });

  it('si la persistencia falla, la carga queda fallida con su texto y se informa el error', async () => {
    const { useCase, repo, registry, failures } = build();
    repo.failWith = new Error('se cayó la base');
    const { card, completion } = await useCase.execute({ file: upload(REAL_CSV), uploadedBy: 'a' });
    await completion;
    const failed = await registry.find(card.id);
    expect(failed?.status).toBe(ImportStatus.Failed);
    expect(failed?.failure).toEqual(expect.any(String));
    expect(failures).toHaveLength(1);
  });

  it.each([
    ['sin archivo', undefined],
    ['otra extensión', upload(REAL_CSV, 'productos.txt')],
    ['vacío', upload('')],
    ['solo encabezado', upload(REAL_CSV.split('\n')[0]!)],
    ['no UTF-8', { name: 'p.csv', size: 3, content: new Uint8Array([0xff, 0xfe, 0x41]) }],
    ['comillas sin cerrar', upload(`${REAL_CSV.split('\n')[0]}\n1,"abc\n`)],
    ['encabezado distinto sin mapeo', upload('a,b\n1,2\n')],
  ])('rechaza el archivo %s sin registrar nada', async (_, file) => {
    const { useCase, registry } = build();
    expect(await fieldsOf(useCase.execute({ file, uploadedBy: 'a' }))).toEqual([ImportPart.File]);
    expect(registry.imports.size).toBe(0);
  });

  it(`rechaza más de ${ImportLimits.MaxRows} filas`, async () => {
    const { useCase } = build();
    const header = REAL_CSV.split('\n')[0];
    const text = [header, ...Array.from({ length: ImportLimits.MaxRows + 1 }, () => 'x')].join(
      '\n',
    );
    expect(await fieldsOf(useCase.execute({ file: upload(text), uploadedBy: 'a' }))).toEqual([
      ImportPart.File,
    ]);
  });

  it('rechaza un mapeo incompleto por campo', async () => {
    const { useCase } = build();
    const fields = await fieldsOf(
      useCase.execute({ file: upload('a,b\n1,2\n'), mapping: '{"upcCode":0}', uploadedBy: 'a' }),
    );
    expect(fields).toContain('mapping.subCategoryCode');
  });
});
