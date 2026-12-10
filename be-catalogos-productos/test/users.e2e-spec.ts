import { INestApplication } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { CookieName, DomainErrorCode as E, Permission, Role } from '../src/common/enums';
import { ERROR_MESSAGES, USERS_ERROR_MESSAGES as M } from '../src/common/messages';
import { PrismaService } from '../src/common/infrastructure/prisma.service';
import { cookie, createTestUser, deleteTestUsers, errorOf, startApp } from './e2e-helpers';

/** Administración de usuarios y roles (diseño HU-03, 5.12). Precondición: base migrada y cargada. */
describe('Usuarios y roles (e2e)', () => {
  const ADMIN = { username: 'e2e-users-admin@prueba.local', password: 'E2e-Admin1' };
  const MANAGER = { username: 'e2e-users-manager@prueba.local', password: 'E2e-Manager1' };
  const LECTOR = 'e2e-lector@prueba.local';
  const INACTIVE = 'e2e-users-inactivo@prueba.local';
  const ROLE = 'e2e-lector';
  const NEW_PASSWORD = 'Lector-2026';
  let app: INestApplication<App>;
  let admin: string;
  let lector: string;

  const login = async (username: string, password: string) =>
    request(app.getHttpServer()).post('/auth/login').send({ username, password });
  const access = async (username: string, password: string) =>
    cookie(await login(username, password), CookieName.Access);
  const as = (session: string) => ({
    get: (url: string) => request(app.getHttpServer()).get(url).set('Cookie', session),
    post: (url: string, body?: object) =>
      request(app.getHttpServer()).post(url).set('Cookie', session).send(body),
    put: (url: string, body: object) =>
      request(app.getHttpServer()).put(url).set('Cookie', session).send(body),
    patch: (url: string, body: object) =>
      request(app.getHttpServer()).patch(url).set('Cookie', session).send(body),
    delete: (url: string) => request(app.getHttpServer()).delete(url).set('Cookie', session),
  });
  const usersOf = (res: request.Response) =>
    res.body as {
      items: { id: number; username: string; role: string; active: boolean }[];
      total: number;
      page: number;
      pageSize: number;
    };
  const cleanUp = async () => {
    await deleteTestUsers(app, [ADMIN.username, MANAGER.username, LECTOR, INACTIVE]);
    await app.get(PrismaService).role.deleteMany({ where: { code: ROLE } });
  };

  beforeAll(async () => {
    app = await startApp((b) =>
      b.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true }),
    );
    await cleanUp();
    await createTestUser(app, ADMIN.username, ADMIN.password, Role.Admin);
    await createTestUser(app, MANAGER.username, MANAGER.password, Role.Manager);
    await createTestUser(app, INACTIVE, 'E2e-Inactivo1', Role.Manager, { active: false });
    admin = await access(ADMIN.username, ADMIN.password);
  });

  afterAll(async () => {
    await cleanUp();
    await app.close();
  });

  it('manager recibe 403 en toda la administración de usuarios y roles', async () => {
    const manager = as(await access(MANAGER.username, MANAGER.password));
    const responses = await Promise.all([
      manager.get('/users'),
      manager.get('/roles'),
      manager.get('/permissions'),
      manager.post('/roles', { code: ROLE, name: 'x', permissions: [Permission.ProductsRead] }),
      manager.post('/users', { username: LECTOR, role: Role.Manager }),
    ]);
    expect(responses.map((r) => r.status)).toEqual([403, 403, 403, 403, 403]);
  });

  it('lista el catálogo de permisos y marca los roles del sistema', async () => {
    const permissions = await as(admin).get('/permissions').expect(200);
    expect(permissions.body).toHaveLength(Object.values(Permission).length);
    const roles = await as(admin).get('/roles').expect(200);
    const body = roles.body as { code: string; system: boolean; permissions: string[] }[];
    expect(body.find((r) => r.code === (Role.Admin as string))).toMatchObject({
      system: true,
      permissions: expect.arrayContaining(Object.values(Permission)) as unknown,
    });
  });

  it('crea un rol propio y un usuario que entra con la temporal y ve sus permisos', async () => {
    const created = await as(admin)
      .post('/roles', { code: ROLE, name: 'Lector e2e', permissions: [Permission.ProductsRead] })
      .expect(201);
    expect(created.body).toEqual({
      code: ROLE,
      name: 'Lector e2e',
      permissions: [Permission.ProductsRead],
      system: false,
      userCount: 0,
    });

    const user = await as(admin)
      .post('/users', { username: 'E2E-Lector@Prueba.local', role: ROLE })
      .expect(201);
    const { user: view, temporaryPassword } = user.body as {
      user: { username: string; mustChangePassword: boolean; createdAt: string };
      temporaryPassword: string;
    };
    expect(view).toMatchObject({ username: LECTOR, mustChangePassword: true });
    expect(view.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

    const temp = await access(LECTOR, temporaryPassword);
    await as(temp).get('/roles').expect(403);
    await as(temp)
      .post('/auth/change-password', {
        currentPassword: temporaryPassword,
        newPassword: NEW_PASSWORD,
      })
      .expect(204);
    lector = await access(LECTOR, NEW_PASSWORD);
    const me = await as(lector).get('/auth/me').expect(200);
    expect(me.body).toMatchObject({ role: ROLE, permissions: [Permission.ProductsRead] });
  });

  it('protege los roles del sistema, los permisos de admin y los roles con usuarios', async () => {
    const cases = await Promise.all([
      as(admin).post('/roles', {
        code: Role.Admin,
        name: 'x',
        permissions: [Permission.ProductsRead],
      }),
      as(admin).post('/roles', {
        code: 'otro-e2e',
        name: 'x',
        permissions: [Permission.UsersManage],
      }),
      as(admin).post('/roles', { code: 'otro-e2e', name: 'x', permissions: ['products:fly'] }),
      as(admin).put(`/roles/${Role.Manager}`, {
        name: 'x',
        permissions: [Permission.ProductsRead],
      }),
      as(admin).delete(`/roles/${Role.Admin}`),
      as(admin).delete(`/roles/${ROLE}`),
      as(admin).post('/users', { username: LECTOR, role: ROLE }),
      as(admin).post('/users', { username: 'e2e-otro@prueba.local', role: 'no-existe' }),
      as(admin).post('/roles', { code: 'Mal Codigo', name: 'x', permissions: [] }),
    ]);
    expect(cases.map((r) => [r.status, errorOf(r).message])).toEqual([
      [409, M[E.RoleAlreadyExists]],
      [400, M[E.AdminOnlyPermission]],
      [400, M[E.UnknownPermission]],
      [400, M[E.RoleProtected]],
      [400, M[E.RoleProtected]],
      [409, M[E.RoleInUse]],
      [409, M[E.UserAlreadyExists]],
      [400, M[E.UnknownRole]],
      [400, ERROR_MESSAGES.validationFailed],
    ]);
  });

  it('cambiar su rol aplica en la petición siguiente sin cerrar su sesión', async () => {
    const res = await as(admin).patch(`/users/${LECTOR}`, { role: Role.Manager }).expect(200);
    expect(res.body).toMatchObject({ role: Role.Manager, active: true });
    const me = await as(lector).get('/auth/me').expect(200);
    expect(me.body).toMatchObject({
      permissions: expect.arrayContaining([Permission.CatalogRead]) as unknown,
    });
    await as(admin).delete(`/roles/${ROLE}`).expect(204);
  });

  it('desactivar corta su sesión y su login responde el 401 único', async () => {
    const res = await as(admin).patch(`/users/${LECTOR}`, { active: false }).expect(200);
    expect(res.body).toMatchObject({ active: false });
    await as(lector).get('/auth/me').expect(401);
    const again = await login(LECTOR, NEW_PASSWORD).then((r) => r);
    expect(again.status).toBe(401);
    expect(errorOf(again).message).toBe('Usuario o contraseña incorrectos');
    const listed = await as(admin).get(`/users/${LECTOR}`).expect(200);
    expect(listed.body).toMatchObject({ active: false, role: Role.Manager });
  });

  it('nadie se desactiva ni se cambia el rol a sí mismo', async () => {
    const res = await as(admin).patch(`/users/${ADMIN.username}`, { active: false });
    expect([res.status, errorOf(res).message]).toEqual([400, M[E.SelfModificationNotAllowed]]);
    await as(admin).get(`/users/nadie-e2e@prueba.local`).expect(404);
    const all = await as(admin).get('/users?pageSize=100').expect(200);
    expect(usersOf(all).items.map((u) => u.username)).toContain(ADMIN.username);
  });

  describe('Entrada robusta', () => {
    it.each([
      ['GET', '/users?q=%00', undefined, 'q'],
      ['GET', '/users/a%00b', undefined, 'username'],
      [
        'POST',
        '/roles',
        { code: 'e2e-nul', name: 'x', permissions: ['products:read', 'x\u0000'] },
        'permissions.1',
      ],
    ])(
      'rechaza el carácter nulo con 400 en el campo, no 500 (%s %s)',
      async (method, url, body, field) => {
        const res =
          method === 'GET'
            ? await as(admin).get(url).expect(400)
            : await as(admin).post(url, body).expect(400);
        expect(errorOf(res).details?.map((d) => d.field)).toEqual([field]);
      },
    );
  });

  describe('Listado', () => {
    const list = async (query = '') => usersOf(await as(admin).get(`/users${query}`).expect(200));

    it('responde el sobre con la primera página ordenada por id', async () => {
      const page = await list();
      expect(page).toMatchObject({ page: 1, pageSize: 20 });
      expect(page.total).toBeGreaterThanOrEqual(3);
      const ids = page.items.map((u) => u.id);
      expect(ids).toEqual([...ids].sort((a, b) => a - b));
    });

    it('busca por usuario sin distinguir mayúsculas', async () => {
      const page = await list('?q=E2E-USERS&pageSize=100');
      expect(page.items.map((u) => u.username)).toEqual(
        expect.arrayContaining([ADMIN.username, MANAGER.username, INACTIVE]),
      );
      for (const u of page.items) expect(u.username).toContain('e2e-users');
    });

    it('un parámetro vacío se trata como ausente', async () => {
      const blank = await list('?page=&pageSize=&q=&sort=&order=&role=&active=%20');
      expect(blank).toMatchObject({ total: (await list()).total, page: 1, pageSize: 20 });
    });

    it.each(['_', '%25', '%5C'])('trata %p como texto literal', async (q) => {
      expect((await list(`?q=${q}`)).total).toBe(0);
    });

    it('filtra por rol normalizado y por estado', async () => {
      const managers = await list('?role=%20MANAGER%20&pageSize=100');
      expect(managers.total).toBeGreaterThan(0);
      for (const u of managers.items) expect(u.role).toBe(Role.Manager);
      const inactive = await list('?active=false&pageSize=100');
      expect(inactive.items.map((u) => u.username)).toContain(INACTIVE);
      for (const u of inactive.items) expect(u.active).toBe(false);
      for (const u of (await list('?active=true&pageSize=100')).items) expect(u.active).toBe(true);
    });

    it('ordena por usuario en ambos sentidos', async () => {
      const asc = (await list('?sort=username&pageSize=100')).items.map((u) => u.username);
      expect(asc).toEqual([...asc].sort());
      const desc = (await list('?sort=username&order=desc&pageSize=100')).items.map(
        (u) => u.username,
      );
      expect(desc).toEqual([...asc].reverse());
    });

    it.each([
      ['active=si', 'active'],
      ['sort=password', 'sort'],
      ['pageSize=101', 'pageSize'],
      ['role=a&role=b', 'role'],
    ])('rechaza %p con 400 en ese parámetro', async (query, field) => {
      const res = await as(admin).get(`/users?${query}`).expect(400);
      expect(errorOf(res).details?.map((d) => d.field)).toContain(field);
    });
  });
});
