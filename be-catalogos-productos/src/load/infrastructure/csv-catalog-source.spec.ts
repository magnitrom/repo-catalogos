import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { CsvCatalogSource, InvalidCsvHeaderError } from './csv-catalog-source';

const REAL_CSV = resolve(__dirname, '../../../../data/productos.csv');
const HEADER =
  'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy';
const LINE = '1,Leche,778100434956,LAC,LAC-LEC,2026-01-19T13:52:50Z,2026-01-31T14:36:50Z,a,b';

function tempCsv(content: string): string {
  const path = join(mkdtempSync(join(tmpdir(), 'csv-')), 'p.csv');
  writeFileSync(path, content, 'utf8');
  return path;
}

describe('CsvCatalogSource', () => {
  it('lee las 120 filas del CSV entregado con su número de línea', async () => {
    const { rows } = await new CsvCatalogSource(REAL_CSV).read();
    expect(rows).toHaveLength(120);
    expect(rows[0]).toEqual({
      line: 2,
      fields: expect.arrayContaining(['1', '795106933306']) as unknown,
    });
  });

  it('respeta comillas y comillas escapadas (Id 109 y 110)', async () => {
    const { rows } = await new CsvCatalogSource(REAL_CSV).read();
    const byId = (id: string) => rows.find((r) => r.fields[0] === id);
    expect(byId('109')?.fields[1]).toBe('Galletas de Avena, Pasas y Miel 300g');
    expect(byId('110')?.fields[1]).toBe('Agua "Premium" Alcalina 600ml');
  });

  it('entrega la fila desplazada (Id 118) con 10 campos para que la política la rechace', async () => {
    const { rows } = await new CsvCatalogSource(REAL_CSV).read();
    const r118 = rows.find((r) => r.fields[0] === '118');
    expect(r118?.fields).toHaveLength(10);
    expect(r118?.line).toBe(116);
  });

  it('lee igual un archivo con BOM y fin de línea CRLF', async () => {
    const { rows } = await new CsvCatalogSource(tempCsv(`\uFEFF${HEADER}\r\n${LINE}\r\n`)).read();
    expect(rows).toEqual([{ line: 2, fields: LINE.split(',') }]);
  });

  it('devuelve nombre, tamaño y encabezado del archivo', async () => {
    const file = await new CsvCatalogSource(REAL_CSV).read();
    expect(file.fileName).toBe('productos.csv');
    expect(file.fileSize).toBeGreaterThan(0);
    expect(file.headers).toEqual(HEADER.split(','));
  });

  it('se detiene con un error claro si la cabecera no es la esperada', async () => {
    const path = tempCsv(`Id,UpcCode,UpcDescription\n${LINE}\n`);
    await expect(new CsvCatalogSource(path).read()).rejects.toThrow(InvalidCsvHeaderError);
  });
});
