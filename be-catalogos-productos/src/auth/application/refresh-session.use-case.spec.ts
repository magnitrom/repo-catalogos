import { AuthSettings } from '../../common/constants';
import { DomainErrorCode } from '../../common/enums';
import { buildAuth, makeUser, SESSION_TTL_MS } from './auth.test-doubles';
import { Login } from './login.use-case';
import { Logout } from './logout.use-case';
import { RefreshSession } from './refresh-session.use-case';

const expired = expect.objectContaining({ code: DomainErrorCode.SessionExpired }) as Error;

async function build(users = [makeUser()]) {
  const d = buildAuth(users);
  const login = new Login(d.users, d.sessions, d.tokens, d.hasher, d.clock, SESSION_TTL_MS);
  const refresh = new RefreshSession(d.users, d.sessions, d.tokens, d.clock);
  const logout = new Logout(d.sessions, d.tokens, d.clock);
  const first = await login.execute({ username: 'admin@prueba.local', password: 'Admin123!' });
  return { ...d, refresh, logout, first };
}

describe('RefreshSession', () => {
  it('rota el refresh: el viejo queda revocado y el nuevo hereda el vencimiento de la sesión', async () => {
    const { refresh, first, clock, sessions } = await build();
    clock.advance(3_600_000);
    const second = await refresh.execute(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect(second.expiresAt).toEqual(first.expiresAt);
    expect(sessions.tokens[0]?.revokedAt).not.toBeNull();
    expect(sessions.tokens[1]?.expiresAt).toEqual(first.expiresAt);
  });

  it('ante el reuso de un refresh ya rotado, pasada la gracia, revoca la sesión entera', async () => {
    const { refresh, first, clock } = await build();
    const second = await refresh.execute(first.refreshToken);
    clock.advance(AuthSettings.RefreshReuseGraceMs);
    await expect(refresh.execute(first.refreshToken)).rejects.toThrow(expired);
    await expect(refresh.execute(second.refreshToken)).rejects.toThrow(expired);
  });

  it('otra pestaña que reusa el refresh recién rotado recibe 401 sin cerrar la sesión', async () => {
    const { refresh, first, clock } = await build();
    const second = await refresh.execute(first.refreshToken);
    clock.advance(AuthSettings.RefreshReuseGraceMs - 1);
    await expect(refresh.execute(first.refreshToken)).rejects.toThrow(expired);
    await expect(refresh.execute(second.refreshToken)).resolves.toBeDefined();
  });

  it('dos refresh simultáneos con la misma cookie: uno rota y la sesión sigue', async () => {
    const { refresh, first } = await build();
    const results = await Promise.allSettled([
      refresh.execute(first.refreshToken),
      refresh.execute(first.refreshToken),
    ]);
    const won = results.find((r) => r.status === 'fulfilled');
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    expect(won).toBeDefined();
    const winner = (won as PromiseFulfilledResult<{ refreshToken: string }>).value;
    await expect(refresh.execute(winner.refreshToken)).resolves.toBeDefined();
  });

  it('rechaza un refresh vencido, ausente o desconocido', async () => {
    const { refresh, first, clock } = await build();
    await expect(refresh.execute(undefined)).rejects.toThrow(expired);
    await expect(refresh.execute('refresh-999')).rejects.toThrow(expired);
    clock.advance(SESSION_TTL_MS);
    await expect(refresh.execute(first.refreshToken)).rejects.toThrow(expired);
  });

  it('rechaza el refresh de una sesión cerrada por logout', async () => {
    const { refresh, logout, first } = await build();
    await logout.execute(first.accessToken);
    await expect(refresh.execute(first.refreshToken)).rejects.toThrow(expired);
  });

  it('rechaza el refresh de un usuario desactivado', async () => {
    const { refresh, first, users } = await build();
    users.users.get(1)!.active = false;
    await expect(refresh.execute(first.refreshToken)).rejects.toThrow(expired);
  });
});

describe('Logout', () => {
  it('revoca la sesión aunque el access token ya haya vencido', async () => {
    const { logout, first, clock, sessions } = await build();
    clock.advance(60 * 60_000);
    await logout.execute(first.accessToken);
    expect(sessions.sessions.get('s1')?.revokedAt).not.toBeNull();
  });

  it('no falla sin token o con un token inválido', async () => {
    const { logout } = await build();
    await expect(logout.execute(undefined)).resolves.toBeUndefined();
    await expect(logout.execute('basura')).resolves.toBeUndefined();
  });
});
