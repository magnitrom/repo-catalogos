import { INestApplication } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { CookieName, DomainErrorCode as E, Permission, Role } from '../src/common/enums';
import { PrismaService } from '../src/common/infrastructure/prisma.service';
import { PRODUCT_ERROR_MESSAGES as M } from '../src/common/messages';
import { cookie, createTestUser, deleteTestUsers, errorOf, startApp } from './e2e-helpers';

/** Catálogo de solo lectura (diseño HU-02). Precondición: base migrada y cargada. */
describe('Catálogo (e2e)', () => {
  const MANAGER = { username: 'e2e-catalog-manager@prueba.local', password: 'E2e-Manager1' };
  const READER = { username: 'e2e-catalog-reader@prueba.local', password: 'E2e-Reader1' };
  /** Rol propio con `products:read` pero sin `catalog:read`. */
  const ROLE = 'e2e-sin-catalogo';
  let app: INestApplication<App>;
  let manager: string;

  const login = async (username: string, password: string) =>
    cookie(
      await request(app.getHttpServer()).post('/auth/login').send({ username, password }),
      CookieName.Access,
    );
  const cleanUp = async () => {
    await deleteTestUsers(app, [MANAGER.username, READER.username]);
    await app.get(PrismaService).role.deleteMany({ where: { code: ROLE } });
  };

  const get = (url: string, session?: string) => {
    const req = request(app.getHttpServer()).get(url);
    return session ? req.set('Cookie', session) : req;
  };

  beforeAll(async () => {
    app = await startApp((b) =>
      b.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true }),
    );
    await cleanUp();
    await app.get(PrismaService).role.create({
      data: {
        code: ROLE,
        name: 'Sin catálogo e2e',
        permissions: { create: [{ permission: { connect: { code: Permission.ProductsRead } } }] },
      },
    });
    await createTestUser(app, MANAGER.username, MANAGER.password, Role.Manager);
    await createTestUser(app, READER.username, READER.password, ROLE);
    manager = await login(MANAGER.username, MANAGER.password);
  });

  afterAll(async () => {
    await cleanUp();
    await app.close();
  });

  it('lista las categorías ordenadas por código con name igual al código', async () => {
    const res = await get('/categories', manager).expect(200);
    expect(res.body).toEqual(
      ['BEB', 'LAC', 'LIM', 'PAN', 'SNK'].map((code) => ({
        code,
        name: code,
        productCount: expect.any(Number) as number,
      })),
    );
  });

  it('lista las subcategorías de una categoría ordenadas por código', async () => {
    const res = await get('/categories/BEB/subcategories', manager).expect(200);
    expect(res.body).toEqual(
      ['BEB-AGU', 'BEB-ENE', 'BEB-GAS', 'BEB-JUG'].map((code) => ({
        code,
        name: code,
        categoryCode: 'BEB',
        productCount: expect.any(Number) as number,
      })),
    );
  });

  it('normaliza el código de la ruta', async () => {
    const plain = await get('/categories/BEB/subcategories', manager).expect(200);
    const padded = await get('/categories/%20beb%20/subcategories', manager).expect(200);
    expect(padded.body).toEqual(plain.body);
  });

  it('responde 404 a una categoría inexistente', async () => {
    const res = await get('/categories/ZZZ/subcategories', manager).expect(404);
    expect(errorOf(res).message).toBe(M[E.CategoryNotFound]);
  });

  it('sin el permiso catalog:read responde 403', async () => {
    const reader = await login(READER.username, READER.password);
    await get('/categories', reader).expect(403);
    await get('/categories/BEB/subcategories', reader).expect(403);
  });

  it('sin sesión responde 401', async () => {
    await get('/categories').expect(401);
    await get('/categories/BEB/subcategories').expect(401);
  });
});
