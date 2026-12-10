import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { ImportLimits } from '../src/common/constants';
import {
  CookieName,
  DomainErrorCode as E,
  ImportOutcome,
  ImportSource,
  ImportStatus,
  Role,
} from '../src/common/enums';
import { IMPORT_ERROR_MESSAGES as M } from '../src/common/messages';
import { PrismaService } from '../src/common/infrastructure/prisma.service';
import { cookie, createTestUser, deleteTestUsers, errorOf, startApp } from './e2e-helpers';

interface Card {
  id: number;
  fileName: string;
  source: ImportSource;
  uploadedBy: string;
  status: ImportStatus;
  totalRows: number;
  outcomes: Record<ImportOutcome, number>;
  products: { valid: number; inserted: number; existing: number };
  finishedAt: string | null;
  failure: string | null;
}

const REAL_CSV = readFileSync(resolve(__dirname, '../../data/productos.csv'));

/** El CSV real sin las filas con comillas, con UPC y Id intercambiados y separado por `;`. */
function reorderedSemicolon(): Buffer {
  const lines = REAL_CSV.toString('utf8').trimEnd().split(/\r?\n/);
  return Buffer.from(
    lines
      .filter((l) => !l.includes('"'))
      .map((l) => {
        const c = l.split(',');
        return [c[2], c[1], c[0], ...c.slice(3)].join(';');
      })
      .join('\n'),
  );
}

/**
 * Carga masiva por la web (diseño 015). Precondición: base migrada y cargada, así que el CSV real
 * no inserta nada (los 111 productos ya existen). Borra al final las cargas que creó.
 */
describe('Cargas (e2e)', () => {
  const ADMIN = { username: 'e2e-imports-admin@prueba.local', password: 'E2e-Admin1' };
  const MANAGER = { username: 'e2e-imports-manager@prueba.local', password: 'E2e-Manager1' };
  let app: INestApplication<App>;
  let admin: string;
  let manager: string;

  const access = async (username: string, password: string) =>
    cookie(
      await request(app.getHttpServer()).post('/auth/login').send({ username, password }),
      CookieName.Access,
    );
  const get = (url: string, session = admin) =>
    request(app.getHttpServer()).get(url).set('Cookie', session);
  const upload = (file: Buffer, name = 'productos.csv', mapping?: string, session = admin) => {
    const r = request(app.getHttpServer())
      .post('/imports')
      .set('Cookie', session)
      .attach('file', file, name);
    return mapping === undefined ? r : r.field('mapping', mapping);
  };
  const removeTestImports = () =>
    app.get(PrismaService).importBatch.deleteMany({ where: { uploadedBy: ADMIN.username } });

  /** Sondea el avance como el Front hasta que la carga termina (tope: 20 s). */
  async function waitFor(id: number): Promise<Card> {
    for (let i = 0; i < 200; i++) {
      const res = await get(`/imports/${id}/progress`).expect(200);
      if ((res.body as { status: ImportStatus }).status !== ImportStatus.Processing) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    return (await get(`/imports/${id}`).expect(200)).body as Card;
  }

  beforeAll(async () => {
    app = await startApp((b) =>
      b.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true }),
    );
    await createTestUser(app, ADMIN.username, ADMIN.password, Role.Admin);
    await createTestUser(app, MANAGER.username, MANAGER.password, Role.Manager);
    admin = await access(ADMIN.username, ADMIN.password);
    manager = await access(MANAGER.username, MANAGER.password);
  });

  afterAll(async () => {
    await removeTestImports();
    await deleteTestUsers(app, [ADMIN.username, MANAGER.username]);
    await app.close();
  });

  describe('con el CSV entregado', () => {
    let id: number;
    let done: Card;

    beforeAll(async () => {
      const res = await upload(REAL_CSV).expect(202);
      const card = res.body as Card;
      expect(card).toMatchObject({
        status: ImportStatus.Processing,
        source: ImportSource.Web,
        uploadedBy: ADMIN.username,
        fileName: 'productos.csv',
        totalRows: 120,
        finishedAt: null,
      });
      id = card.id;
      done = await waitFor(id);
    });

    it('termina con las cifras de la consola y sin insertar sobre la base ya cargada', () => {
      expect(done.status).toBe(ImportStatus.Completed);
      expect(done.outcomes).toEqual({
        [ImportOutcome.Accepted]: 104,
        [ImportOutcome.Normalized]: 3,
        [ImportOutcome.AcceptedWithObservations]: 4,
        [ImportOutcome.Rejected]: 9,
      });
      expect(done.products).toEqual({ valid: 111, inserted: 0, existing: 111 });
      expect(done).toMatchObject({
        categories: 5,
        subCategories: 17,
        usersInserted: [],
        mapping: { sourceId: 'Id', upcCode: 'UpcCode' },
      });
    });

    it('el avance de una carga terminada da todas las filas procesadas', async () => {
      const res = await get(`/imports/${id}/progress`).expect(200);
      expect(res.body).toEqual({
        status: ImportStatus.Completed,
        processedRows: 120,
        totalRows: 120,
      });
    });

    it('filtra las filas: con hallazgos por defecto, todas o un resultado', async () => {
      const total = async (query: string) =>
        ((await get(`/imports/${id}/rows${query}`).expect(200)).body as { total: number }).total;
      expect(await total('')).toBe(16);
      expect(await total('?outcome=all')).toBe(120);
      expect(await total('?outcome=rejected')).toBe(9);
      expect(await total('?outcome=')).toBe(16);
    });

    it('busca en las celdas originales y ordena por gravedad', async () => {
      const found = await get(`/imports/${id}/rows?outcome=all&q=Premium`).expect(200);
      expect((found.body as { items: { sourceId: string }[] }).items[0]?.sourceId).toBe('110');
      const bySeverity = await get(`/imports/${id}/rows?sort=outcome&order=desc&pageSize=1`);
      expect((bySeverity.body as { items: { outcome: string }[] }).items[0]?.outcome).toBe(
        ImportOutcome.Rejected,
      );
    });

    it('descarga el reporte como adjunto con la forma del de la consola', async () => {
      const res = await get(`/imports/${id}/report`).expect(200);
      expect(res.headers['content-disposition']).toBe(
        `attachment; filename="carga-${id}-reporte.json"`,
      );
      const report = res.body as {
        rows: unknown[];
        summary: { totalRows: number };
        fileName: string;
      };
      expect(report.rows).toHaveLength(120);
      expect(report.summary.totalRows).toBe(120);
      expect(report.fileName).toBe('productos.csv');
    });

    it('aparece primera en el histórico y se encuentra por número', async () => {
      const page = (await get('/imports').expect(200)).body as { items: Card[] };
      expect(page.items[0]?.id).toBe(id);
      const byId = (await get(`/imports?q=%23${id}`).expect(200)).body as { items: Card[] };
      expect(byId.items.map((c) => c.id)).toContain(id);
    });
  });

  it('con columnas reordenadas, `;` y su mapeo, clasifica igual que el archivo original', async () => {
    const mapping = JSON.stringify({
      upcCode: 0,
      upcDescription: 1,
      sourceId: 2,
      categoryCode: 3,
      subCategoryCode: 4,
      dateAdded: 5,
      updatedDate: 6,
      addedBy: 7,
      modifiedBy: 8,
    });
    const res = await upload(reorderedSemicolon(), 'otra.csv', mapping).expect(202);
    const done = await waitFor((res.body as Card).id);
    expect(done.status).toBe(ImportStatus.Completed);
    expect(done.totalRows).toBe(118);
    expect(done.products.inserted).toBe(0);
  });

  it('responde 409 si ya hay una carga en proceso', async () => {
    const first = await upload(REAL_CSV).expect(202);
    const second = await upload(REAL_CSV).expect(409);
    expect(errorOf(second)).toMatchObject({
      message: M[E.ImportInProgress],
    });
    await waitFor((first.body as Card).id);
  });

  it.each([
    ['sin archivo', () => request(app.getHttpServer()).post('/imports').set('Cookie', admin)],
    ['vacío', () => upload(Buffer.alloc(0))],
    ['solo encabezado', () => upload(Buffer.from('Id,UpcDescription\n'))],
    ['de otra extensión', () => upload(REAL_CSV, 'productos.txt')],
    ['que no está en UTF-8', () => upload(Buffer.from([0x49, 0x64, 0x0a, 0xff, 0x0a]))],
  ])('400 para un archivo %s, con `details` en file', async (_, send) => {
    const res = await send().expect(400);
    expect(errorOf(res).details?.map((d) => d.field)).toEqual(['file']);
  });

  it('400 con `details` por campo para un mapeo incompleto o repetido', async () => {
    const res = await upload(REAL_CSV, 'p.csv', '{"upcCode":2,"subCategoryCode":2}').expect(400);
    const fields = errorOf(res).details?.map((d) => d.field);
    expect(fields).toEqual(
      expect.arrayContaining(['mapping.subCategoryCode', 'mapping.dateAdded']) as unknown,
    );
  });

  it('413 si el archivo supera el tamaño', async () => {
    await upload(Buffer.alloc(ImportLimits.MaxFileBytes + 1, 'a')).expect(413);
  });

  it('401 sin sesión y 403 para manager', async () => {
    await request(app.getHttpServer()).get('/imports').expect(401);
    await get('/imports', manager).expect(403);
    await upload(REAL_CSV, 'p.csv', undefined, manager).expect(403);
  });

  it('404 para una carga que no existe y 400 para un id inválido', async () => {
    const res = await get('/imports/999999').expect(404);
    expect(errorOf(res).message).toBe(M[E.ImportNotFound]);
    await get('/imports/999999/progress').expect(404);
    await get('/imports/999999/rows').expect(404);
    await get('/imports/abc').expect(400);
  });
});
