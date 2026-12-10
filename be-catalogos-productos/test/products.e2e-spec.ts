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
  const pageOf = (res: request.Response) =>
    res.body as { items: ProductBody[]; total: number; page: number; pageSize: number };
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

  describe('Conteos del catálogo', () => {
    type Counted = { code: string; productCount: number };
    const counts = async (url: string) => (await as(admin).get(url).expect(200)).body as Counted[];
    const totalOf = async (query = '') =>
      pageOf(await as(admin).get(`/products${query}`).expect(200)).total;
    const countOf = (rows: Counted[], code: string) =>
      rows.find((r) => r.code === code)?.productCount;

    it('coinciden con los totales del listado', async () => {
      const categories = await counts('/categories');
      expect(categories.reduce((sum, c) => sum + c.productCount, 0)).toBe(await totalOf());
      expect(countOf(categories, 'BEB')).toBe(await totalOf('?categoryCode=BEB'));
      const subs = await counts('/categories/BEB/subcategories');
      expect(subs.reduce((sum, s) => sum + s.productCount, 0)).toBe(countOf(categories, 'BEB'));
      expect(countOf(subs, 'BEB-AGU')).toBe(await totalOf('?subCategoryCode=BEB-AGU'));
    });

    it('un producto nuevo suma uno a su subcategoría y a su categoría', async () => {
      const before = [await counts('/categories'), await counts('/categories/BEB/subcategories')];
      await as(admin).post('/products', valid).expect(201);
      const after = [await counts('/categories'), await counts('/categories/BEB/subcategories')];
      expect(countOf(after[0]!, 'BEB')).toBe(countOf(before[0]!, 'BEB')! + 1);
      expect(countOf(after[1]!, 'BEB-AGU')).toBe(countOf(before[1]!, 'BEB-AGU')! + 1);
      expect(countOf(after[1]!, 'BEB-JUG')).toBe(countOf(before[1]!, 'BEB-JUG'));
    });
  });

  describe('Listado', () => {
    const list = async (query = '') => pageOf(await as(admin).get(`/products${query}`).expect(200));
    const plain = (text: string) =>
      text
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();

    it('un parámetro vacío o de solo espacios se trata como ausente', async () => {
      const ids = (p: { items: { id: number }[] }) => p.items.map((i) => i.id);
      const plain = await list();
      const blank = await list(
        '?page=&pageSize=&q=&sort=&order=&categoryCode=&subCategoryCode=%20',
      );
      expect(blank).toMatchObject({ total: plain.total, page: 1, pageSize: 20 });
      expect(ids(blank)).toEqual(ids(plain));
      expect((await list('?page=%20&pageSize=%20')).page).toBe(1);
    });

    it('sin parámetros devuelve la primera página de 20 ordenada por id', async () => {
      const page = await list();
      expect(page).toMatchObject({ page: 1, pageSize: 20 });
      expect(page.total).toBeGreaterThanOrEqual(111);
      const ids = page.items.map((p) => p.id);
      expect(ids).toHaveLength(20);
      expect(ids).toEqual([...ids].sort((a, b) => a - b));
    });

    it('pagina con offset: la página 2 de 5 son los ítems 6 a 10', async () => {
      const ten = await list('?pageSize=10&page=1');
      const second = await list('?pageSize=5&page=2');
      expect(second.items.map((p) => p.id)).toEqual(ten.items.slice(5).map((p) => p.id));
      expect(second.total).toBe(ten.total);
    });

    it.each(['azucar', 'AZÚCAR'])('busca %p sin mayúsculas ni tildes', async (q) => {
      const page = await list(`?q=${encodeURIComponent(q)}`);
      expect(page.total).toBeGreaterThan(0);
      for (const p of page.items) expect(plain(p.upcDescription ?? '')).toContain('azucar');
    });

    it('busca por parte del UPC', async () => {
      const page = await list('?q=0104&pageSize=100');
      expect(page.items.map((p) => p.upcCode)).toContain('010433218194');
      for (const p of page.items) expect(p.upcCode).toContain('0104');
    });

    it.each(['%25', '_', '%5C'])('trata %p como texto literal', async (q) => {
      expect((await list(`?q=${q}`)).total).toBe(0);
    });

    // unaccent convierte el ancho completo en `%`, `_` y `\`: el escape va después de normalizar.
    it.each(['％', '＿', '＼'])('trata el comodín de ancho completo %p como literal', async (q) => {
      expect((await list(`?q=${encodeURIComponent(q)}`)).total).toBe(0);
    });

    it('una búsqueda de solo espacios no filtra', async () => {
      expect((await list('?q=%20%20')).total).toBe((await list()).total);
    });

    it('filtra por categoría y subcategoría normalizando el código', async () => {
      const byCategory = await list('?categoryCode=%20beb%20&pageSize=100');
      expect(byCategory.total).toBeGreaterThan(0);
      for (const p of byCategory.items) expect(p.categoryCode).toBe('BEB');
      const bySub = await list('?subCategoryCode=BEB-AGU&pageSize=100');
      expect(bySub.total).toBeGreaterThan(0);
      for (const p of bySub.items) expect(p.subCategoryCode).toBe('BEB-AGU');
      expect((await list('?categoryCode=ZZZ')).total).toBe(0);
    });

    it('ordena por fecha de modificación descendente', async () => {
      const dates = (await list('?sort=updatedDate&order=desc&pageSize=100')).items.map(
        (p) => p.updatedDate,
      );
      expect(dates).toEqual([...dates].sort().reverse());
    });

    it('ordena la descripción en español con los null al final, y al principio en desc', async () => {
      const asc = (await list('?sort=upcDescription&pageSize=100&page=1')).items;
      const texts = asc.map((p) => p.upcDescription).filter((d): d is string => d !== null);
      expect(texts).toEqual([...texts].sort((a, b) => a.localeCompare(b, 'es')));
      const all = await list('?sort=upcDescription&pageSize=100&page=2');
      expect(all.items.at(-1)?.upcDescription ?? null).toBeNull();
      const desc = await list('?sort=upcDescription&order=desc&pageSize=1');
      expect(desc.items[0]?.upcDescription).toBeNull();
    });

    // categoryCode tiene 5 valores para más de 100 filas: casi todo es empate y lo decide el id.
    it.each(['asc', 'desc'])(
      'con empates en el orden (%s) desempata por id y recorrer las páginas no repite ni pierde filas',
      async (order) => {
        const q = `?sort=categoryCode&order=${order}`;
        const pages = await Promise.all([1, 2, 3].map((n) => list(`${q}&pageSize=7&page=${n}`)));
        const whole = await list(`${q}&pageSize=21`);
        const ids = whole.items.map((i) => i.id);
        expect(pages.flatMap((p) => p.items.map((i) => i.id))).toEqual(ids);
        const sign = order === 'asc' ? 1 : -1;
        whole.items.slice(1).forEach((item, i) => {
          const prev = whole.items[i]!;
          if (item.categoryCode === prev.categoryCode)
            expect(sign * (item.id - prev.id)).toBeGreaterThan(0);
        });
      },
    );

    it('una página fuera de rango responde vacía con el total real', async () => {
      const page = await list('?page=999');
      expect(page.items).toEqual([]);
      expect(page.total).toBe((await list()).total);
    });

    it.each([
      ['pageSize=101', 'pageSize'],
      ['pageSize=0', 'pageSize'],
      ['page=0', 'page'],
      ['page=1e3', 'page'],
      ['page=1.5', 'page'],
      ['sort=password', 'sort'],
      ['order=up', 'order'],
      [`q=${'x'.repeat(101)}`, 'q'],
      ['color=rojo', 'color'],
      ['page=1&page=2', 'page'],
      ['q=a&q=b', 'q'],
    ])('rechaza %p con 400 en ese parámetro', async (query, field) => {
      const res = await as(admin).get(`/products?${query}`).expect(400);
      expect(errorOf(res).details?.map((d) => d.field)).toContain(field);
    });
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
    ['UPC numérico de 12 dígitos', { ...valid, upcCode: 731135748917 }, 'upcCode'],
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

  describe('Entrada robusta', () => {
    const pairs = (res: request.Response) =>
      (errorOf(res).details ?? []).map((d) => `${d.field}|${d.message}`);

    it('rechaza el carácter nulo en el cuerpo con 400 en el campo, no 500', async () => {
      const res = await as(admin)
        .post('/products', { ...valid, upcDescription: 'a\u0000b' })
        .expect(400);
      expect(errorOf(res).details?.map((d) => d.field)).toEqual(['upcDescription']);
    });

    it('rechaza un JSON anidado en exceso con 400 en el campo, no 500', async () => {
      const deep = `{"upcDescription":${'['.repeat(3000)}${']'.repeat(3000)}}`;
      const res = await request(app.getHttpServer())
        .post('/products')
        .set('Cookie', admin)
        .set('Content-Type', 'application/json')
        .send(deep)
        .expect(400);
      expect(errorOf(res).details?.[0]?.field).toMatch(/^upcDescription\.0/);
    });

    it('rechaza el carácter nulo en la búsqueda con 400 en q', async () => {
      const res = await as(admin).get('/products?q=%00').expect(400);
      expect(errorOf(res).details?.map((d) => d.field)).toEqual(['q']);
    });

    it.each([
      ['/products?page=abc', 'GET'],
      ['/products', 'POST'],
    ])('no repite errores en details (%s %s)', async (url, method) => {
      const res =
        method === 'GET'
          ? await as(admin).get(url).expect(400)
          : await as(admin)
              .post(url, { ...valid, upcCode: 731135748917 })
              .expect(400);
      expect(pairs(res).length).toBeGreaterThan(0);
      expect(new Set(pairs(res)).size).toBe(pairs(res).length);
    });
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
    expect(pageOf(await as(manager).get('/products').expect(200)).total).toBeGreaterThan(0);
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
