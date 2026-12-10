import { INestApplication } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthSettings } from '../src/common/constants';
import { PrismaService } from '../src/common/infrastructure/prisma.service';
import {
  cookie,
  cookiesOf,
  createTestUser,
  deleteTestUsers,
  errorOf,
  startApp,
} from './e2e-helpers';

const ADMIN = { username: 'e2e-admin@prueba.local', password: 'E2e-Admin1' };
const MANAGER = { username: 'e2e-manager@prueba.local', password: 'E2e-Manager1' };
const MSG = {
  credentials: 'Usuario o contraseña incorrectos',
  login: 'Inicia sesión para continuar',
  forbidden: 'No tienes permiso para esta acción',
  pending: 'Debes cambiar tu contraseña temporal antes de continuar',
};

interface SessionBody {
  accessToken: string;
  user: { username: string; role: string; permissions: string[]; mustChangePassword: boolean };
}

describe('Autenticación (e2e)', () => {
  let app: INestApplication<App>;
  const http = () => request(app.getHttpServer());
  const login = (u: { username: string; password: string }) => http().post('/auth/login').send(u);

  beforeAll(async () => {
    // El límite de intentos se prueba aparte (auth-throttle.e2e-spec.ts).
    app = await startApp((b) =>
      b.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true }),
    );
    await createTestUser(app, ADMIN.username, ADMIN.password, 'admin');
    await createTestUser(app, MANAGER.username, MANAGER.password, 'manager');
  });

  afterAll(async () => {
    await deleteTestUsers(app, [ADMIN.username, MANAGER.username]);
    await app.close();
  });

  it('login responde la sesión y escribe las dos cookies seguras', async () => {
    const res = await login(ADMIN).expect(200);
    const body = res.body as SessionBody;
    expect(body.accessToken).toEqual(expect.any(String));
    expect(body.user).toMatchObject({
      username: ADMIN.username,
      role: 'admin',
      mustChangePassword: false,
    });
    const [access, refresh] = ['access_token', 'refresh_token'].map((n) =>
      cookiesOf(res).find((c) => c.startsWith(`${n}=`)),
    );
    for (const c of [access, refresh]) {
      expect(c).toMatch(/HttpOnly/);
      expect(c).toMatch(/SameSite=Strict/);
      expect(c).toMatch(/Max-Age=604800/);
    }
    expect(access).toMatch(/Path=\/;/);
    expect(refresh).toMatch(/Path=\/auth\/refresh/);
  });

  it('usuario inexistente y contraseña mala responden el mismo 401', async () => {
    const a = await login({ username: 'nadie@prueba.local', password: 'x' }).expect(401);
    const b = await login({ ...ADMIN, password: 'mala' }).expect(401);
    expect(errorOf(a).message).toBe(MSG.credentials);
    expect(errorOf(b).message).toBe(MSG.credentials);
  });

  it('valida el cuerpo del login: obligatorio y sin campos extra', async () => {
    const missing = await http().post('/auth/login').send({ username: ADMIN.username }).expect(400);
    expect(errorOf(missing).details?.map((d) => d.field)).toContain('password');
    const extra = await http()
      .post('/auth/login')
      .send({ ...ADMIN, role: 'admin' })
      .expect(400);
    expect(errorOf(extra).details).toEqual([
      { field: 'role', message: 'no es un campo permitido' },
    ]);
  });

  it('/auth/me exige sesión y acepta cookie o Bearer; ignora X-Jwt-Secret', async () => {
    const none = await http().get('/auth/me').expect(401);
    expect(errorOf(none).message).toBe(MSG.login);
    const res = await login(ADMIN);
    const { accessToken } = res.body as SessionBody;
    await http().get('/auth/me').set('Cookie', cookie(res, 'access_token')).expect(200);
    const viaBearer = await http()
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect((viaBearer.body as SessionBody['user']).username).toBe(ADMIN.username);
    await http()
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Jwt-Secret', 'otro-secreto')
      .expect(200);
  });

  it('rechaza tokens firmados con otro secreto, sin firma o basura', async () => {
    const forged = sign({ sub: 1, sid: '00000000-0000-0000-0000-000000000000' }, 'otro-secreto');
    const none =
      Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url') +
      '.' +
      Buffer.from('{"sub":1,"sid":"x"}').toString('base64url') +
      '.';
    for (const token of [forged, none, 'abc']) {
      const res = await http().get('/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
      expect(errorOf(res).message).toBe(MSG.login);
    }
  });

  it('refresh rota la cookie; otra pestaña que reusa la vieja al instante no cierra la sesión', async () => {
    const first = await login(ADMIN);
    const second = await http()
      .post('/auth/refresh')
      .set('Cookie', cookie(first, 'refresh_token'))
      .expect(200);
    expect(cookie(second, 'refresh_token')).not.toBe(cookie(first, 'refresh_token'));
    await http().post('/auth/refresh').set('Cookie', cookie(first, 'refresh_token')).expect(401);
    await http().get('/auth/me').set('Cookie', cookie(second, 'access_token')).expect(200);
  });

  it('reusar un refresh rotado hace más que la gracia cierra la sesión', async () => {
    const first = await login(ADMIN);
    const second = await http()
      .post('/auth/refresh')
      .set('Cookie', cookie(first, 'refresh_token'))
      .expect(200);
    const sessionOf = await app.get(PrismaService).refreshToken.findFirstOrThrow({
      where: { revokedAt: { not: null }, session: { user: { username: ADMIN.username } } },
      orderBy: { id: 'desc' },
    });
    await app.get(PrismaService).refreshToken.updateMany({
      where: { sessionId: sessionOf.sessionId, revokedAt: { not: null } },
      data: { revokedAt: new Date(Date.now() - 2 * AuthSettings.RefreshReuseGraceMs) },
    });
    await http().post('/auth/refresh').set('Cookie', cookie(first, 'refresh_token')).expect(401);
    await http().post('/auth/refresh').set('Cookie', cookie(second, 'refresh_token')).expect(401);
    await http().get('/auth/me').set('Cookie', cookie(second, 'access_token')).expect(401);
  });

  it('logout revoca la sesión, borra las cookies y el access anterior deja de valer', async () => {
    const res = await login(ADMIN);
    const out = await http()
      .post('/auth/logout')
      .set('Cookie', cookie(res, 'access_token'))
      .expect(204);
    expect(cookiesOf(out).some((c) => c.startsWith('access_token=;'))).toBe(true);
    await http().get('/auth/me').set('Cookie', cookie(res, 'access_token')).expect(401);
    await http().post('/auth/refresh').set('Cookie', cookie(res, 'refresh_token')).expect(401);
    await http().post('/auth/logout').expect(204);
  });

  it('manager no puede restablecer contraseñas', async () => {
    const res = await login(MANAGER);
    const denied = await http()
      .post(`/auth/users/${ADMIN.username}/reset-password`)
      .set('Cookie', cookie(res, 'access_token'))
      .expect(403);
    expect(errorOf(denied).message).toBe(MSG.forbidden);
  });

  it('con la temporal solo se usa me y change-password hasta cambiarla', async () => {
    const admin = await login(ADMIN);
    const reset = await http()
      .post(`/auth/users/${MANAGER.username}/reset-password`)
      .set('Cookie', cookie(admin, 'access_token'))
      .expect(200);
    const { temporaryPassword } = reset.body as { temporaryPassword: string };

    const temp = await login({ username: MANAGER.username, password: temporaryPassword }).expect(
      200,
    );
    expect((temp.body as SessionBody).user.mustChangePassword).toBe(true);
    const auth = cookie(temp, 'access_token');
    await http().get('/auth/me').set('Cookie', auth).expect(200);
    const blocked = await http()
      .post(`/auth/users/${ADMIN.username}/reset-password`)
      .set('Cookie', auth)
      .expect(403);
    expect(errorOf(blocked).message).toBe(MSG.pending);

    await http()
      .post('/auth/change-password')
      .set('Cookie', auth)
      .send({ currentPassword: temporaryPassword, newPassword: MANAGER.password })
      .expect(204);
    const me = await http().get('/auth/me').set('Cookie', auth).expect(200);
    expect((me.body as SessionBody['user']).mustChangePassword).toBe(false);
  });

  it('restablecer la propia contraseña da 400 y un usuario inexistente 404', async () => {
    const admin = cookie(await login(ADMIN), 'access_token');
    await http()
      .post(`/auth/users/${ADMIN.username}/reset-password`)
      .set('Cookie', admin)
      .expect(400);
    await http()
      .post('/auth/users/nadie@prueba.local/reset-password')
      .set('Cookie', admin)
      .expect(404);
  });

  it('un cambio de rol en la base se refleja en la petición siguiente', async () => {
    const auth = cookie(await login(MANAGER), 'access_token');
    const prisma = app.get(PrismaService);
    const admin = await prisma.role.findUniqueOrThrow({ where: { code: 'admin' } });
    const manager = await prisma.role.findUniqueOrThrow({ where: { code: 'manager' } });
    await prisma.user.update({ where: { username: MANAGER.username }, data: { roleId: admin.id } });
    const me = await http().get('/auth/me').set('Cookie', auth).expect(200);
    expect((me.body as SessionBody['user']).role).toBe('admin');
    await prisma.user.update({
      where: { username: MANAGER.username },
      data: { roleId: manager.id },
    });
  });

  it('un usuario borrado con su sesión viva recibe 401 en la petición siguiente', async () => {
    const auth = cookie(await login(MANAGER), 'access_token');
    await deleteTestUsers(app, [MANAGER.username]);
    await http().get('/auth/me').set('Cookie', auth).expect(401);
  });
});
