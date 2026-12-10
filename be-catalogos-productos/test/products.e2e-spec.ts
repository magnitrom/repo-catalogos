import { INestApplication } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { CookieName, DomainErrorCode as E, Role } from '../src/common/enums';
import { PRODUCT_ERROR_MESSAGES as M } from '../src/common/messages';
import { PrismaService } from '../src/common/infrastructure/prisma.service';
import { cookie, createTestUser, deleteTestUsers, errorOf, startApp } from './e2e-helpers';

interface ProductBody {
  id: number;
  upcDescription: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/**
 * Productos (diseño HU-02) y permisos de manager (HU-04). Precondición: base migrada y cargada. Usa
 * UPC propios con el prefijo `0999990` y nunca toca los 111 productos del CSV.
 */
describe('Productos (e2e)', () => {
  const ADMIN = { username: 'e2e-products-admin@prueba.local', password: 'E2e-Admin1' };
  const MANAGER = { username: 'e2e-products-manager@prueba.local', password: 'E2e-Manager1' };
  const UPC_PREFIX = '0999990';
  const upc = (n: number) => `${UPC_PREFIX}${String(n).padStart(5, '0')}`;
  const valid = { upcCode: upc(1), categoryCode: 'BEB', subCategoryCode: 'BEB-AGU' };
  let app: INestApplication<App>;
  let admin: string;
  let manager: string;

  const access = async (username: string, password: string) =>
    cookie(
      await request(app.getHttpServer()).post('/auth/login').send({ username, password }),
      CookieName.Access,
    );
  const as = (session?: string) => {
    const withCookie = (r: request.Test) => (session ? r.set('Cookie', session) : r);
    const server = () => request(app.getHttpServer());
    return {
      get: (url: string) => withCookie(server().get(url)),
      post: (url: string, body: unknown) => withCookie(server().post(url)).send(body as object),
      put: (url: string, body: unknown) => withCookie(server().put(url)).send(body as object),
      patch: (url: string, body: unknown) => withCookie(server().patch(url)).send(body as object),
      delete: (url: string) => withCookie(server().delete(url)),
    };
  };
  const productOf = (res: request.Response) => res.body as ProductBody;
  const removeTestProducts = () =>
    app.get(PrismaService).product.deleteMany({ where: { upcCode: { startsWith: UPC_PREFIX } } });

  beforeAll(async () => {
    app = await startApp((b) =>
      b.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true }),
    );
    await removeTestProducts();
    await createTestUser(app, ADMIN.username, ADMIN.password, Role.Admin);
    await createTestUser(app, MANAGER.username, MANAGER.password, Role.Manager);
    admin = await access(ADMIN.username, ADMIN.password);
    manager = await access(MANAGER.username, MANAGER.password);
  });

  afterEach(removeTestProducts);

  afterAll(async () => {
    await removeTestProducts();
    await deleteTestUsers(app, [ADMIN.username, MANAGER.username]);
    await app.close();
  });

  it('lista al menos los 111 productos del CSV ordenados por id', async () => {
    const res = await as(admin).get('/products').expect(200);
    const ids = (res.body as ProductBody[]).map((p) => p.id);
    expect(ids.length).toBeGreaterThanOrEqual(111);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
  });

  it('recorre crear, leer, PUT, PATCH y DELETE con la auditoría del servidor', async () => {
    const created = await as(admin)
      .post('/products', { ...valid, upcDescription: '  Agua e2e  ' })
      .expect(201);
    const product = productOf(created);
    expect(product).toMatchObject({
      upcCode: upc(1),
      upcDescription: 'Agua e2e',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-AGU',
      addedBy: ADMIN.username,
      modifiedBy: ADMIN.username,
    });
    expect(product.upcCode.startsWith('0')).toBe(true);
    expect(product.dateAdded).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect(product.updatedDate).toBe(product.dateAdded);

    const url = `/products/${product.id}`;
    expect(productOf(await as(admin).get(url).expect(200))).toEqual(product);

    const replaced = productOf(
      await as(admin)
        .put(url, { ...valid, upcCode: ` ${upc(1)} `, subCategoryCode: 'BEB-JUG' })
        .expect(200),
    );
    expect(replaced).toMatchObject({
      upcCode: upc(1),
      upcDescription: null,
      subCategoryCode: 'BEB-JUG',
      dateAdded: product.dateAdded,
      addedBy: ADMIN.username,
    });

    const described = productOf(
      await as(admin).patch(url, { upcDescription: 'Jugo e2e' }).expect(200),
    );
    expect(described.upcDescription).toBe('Jugo e2e');
    const cleared = productOf(await as(admin).patch(url, { upcDescription: '' }).expect(200));
    expect(cleared.upcDescription).toBeNull();
    const untouched = productOf(await as(admin).patch(url, {}).expect(200));
    expect(untouched).toEqual(cleared);

    await as(admin).delete(url).expect(204);
    const gone = await as(admin).get(url).expect(404);
    expect(errorOf(gone).message).toBe(M[E.ProductNotFound]);
  });

  it('normaliza códigos con espacios y minúsculas', async () => {
    const res = await as(admin)
      .post('/products', { upcCode: upc(2), categoryCode: ' beb ', subCategoryCode: ' beb-agu ' })
      .expect(201);
    expect(productOf(res)).toMatchObject({ categoryCode: 'BEB', subCategoryCode: 'BEB-AGU' });
  });

  it.each([
    ['falta upcCode', { categoryCode: 'BEB', subCategoryCode: 'BEB-AGU' }, 'upcCode'],
    ['UPC de 11 dígitos', { ...valid, upcCode: '09999900001' }, 'upcCode'],
    ['UPC con letras', { ...valid, upcCode: '09999900000A' }, 'upcCode'],
    ['UPC numérico, que perdería el cero', { ...valid, upcCode: 99990000001 }, 'upcCode'],
    ['falta categoryCode', { upcCode: upc(3), subCategoryCode: 'BEB-AGU' }, 'categoryCode'],
    [
      'descripción de 201 caracteres',
      { ...valid, upcDescription: 'x'.repeat(201) },
      'upcDescription',
    ],
    ['envía addedBy', { ...valid, addedBy: 'otro@prueba.local' }, 'addedBy'],
    ['envía id', { ...valid, id: 5 }, 'id'],
  ])('POST rechaza con 400: %s', async (_case, body, field) => {
    const res = await as(admin).post('/products', body).expect(400);
    expect(errorOf(res).details?.map((d) => d.field)).toContain(field);
  });

  it.each([
    ['categoría inexistente', { ...valid, categoryCode: 'ZZZ' }, E.UnknownCategory, 'categoryCode'],
    [
      'subcategoría inexistente',
      { ...valid, subCategoryCode: 'BEB-ZZZ' },
      E.UnknownSubCategory,
      'subCategoryCode',
    ],
    [
      'subcategoría de otra categoría',
      { ...valid, subCategoryCode: 'LAC-LEC' },
      E.SubCategoryMismatch,
      'subCategoryCode',
    ],
  ] as const)('POST rechaza con 400: %s', async (_case, body, code, field) => {
    const res = await as(admin).post('/products', body).expect(400);
    expect(errorOf(res)).toMatchObject({
      message: M[code],
      details: [{ field, message: M[code] }],
    });
  });

  it('rechaza con 409 un UPC repetido en el alta', async () => {
    await as(admin).post('/products', valid).expect(201);
    const res = await as(admin).post('/products', valid).expect(409);
    expect(errorOf(res)).toMatchObject({
      message: M[E.DuplicateUpcCode],
      details: [{ field: 'upcCode', message: M[E.DuplicateUpcCode] }],
    });
  });

  it('dos altas simultáneas con el mismo UPC dan 201 y 409, nunca 500', async () => {
    const body = { ...valid, upcCode: upc(4) };
    const statuses = (
      await Promise.all([as(admin).post('/products', body), as(admin).post('/products', body)])
    ).map((r) => r.status);
    expect(statuses.sort()).toEqual([201, 409]);
  });

  it('no deja cambiar el UPC en PUT ni en PATCH, ni poner null en un obligatorio', async () => {
    const { id } = productOf(await as(admin).post('/products', valid).expect(201));
    const url = `/products/${id}`;
    for (const res of [
      await as(admin)
        .put(url, { ...valid, upcCode: upc(5) })
        .expect(400),
      await as(admin)
        .patch(url, { upcCode: upc(5) })
        .expect(400),
    ]) {
      expect(errorOf(res)).toMatchObject({
        message: M[E.UpcCodeImmutable],
        details: [{ field: 'upcCode' }],
      });
    }
    const nulled = await as(admin).patch(url, { categoryCode: null }).expect(400);
    expect(errorOf(nulled).details?.map((d) => d.field)).toContain('categoryCode');
    const mismatch = await as(admin).patch(url, { categoryCode: 'LAC' }).expect(400);
    expect(errorOf(mismatch).message).toBe(M[E.SubCategoryMismatch]);
  });

  it.each(['1e3', '0', '-1', '99999999999', 'abc', '1.5'])(
    'rechaza el id %p con 400',
    async (id) => {
      const res = await as(admin).get(`/products/${id}`).expect(400);
      expect(errorOf(res).details?.map((d) => d.field)).toContain('id');
    },
  );

  it('responde 404 a un id válido que no existe', async () => {
    await as(admin).get('/products/2147483647').expect(404);
    await as(admin).delete('/products/2147483647').expect(404);
    await as(admin).patch('/products/2147483647', {}).expect(404);
  });

  it('HU-04: manager lee pero no escribe productos', async () => {
    const { id } = productOf(await as(admin).post('/products', valid).expect(201));
    const url = `/products/${id}`;
    await as(manager).get('/products').expect(200);
    await as(manager).get(url).expect(200);
    const writes = await Promise.all([
      as(manager).post('/products', { ...valid, upcCode: upc(6) }),
      as(manager).put(url, valid),
      as(manager).patch(url, { upcDescription: 'x' }),
      as(manager).delete(url),
    ]);
    expect(writes.map((r) => r.status)).toEqual([403, 403, 403, 403]);
    await as(admin).get(url).expect(200);
  });

  it('sin sesión responde 401', async () => {
    await as().get('/products').expect(401);
    await as().post('/products', valid).expect(401);
  });
});
