import { DomainErrorCode } from '../../common/enums';
import { buildAuth, makeUser, NOW, SESSION_TTL_MS } from './auth.test-doubles';
import { Login } from './login.use-case';

const code = (c: DomainErrorCode) => expect.objectContaining({ code: c }) as Error;

function build(users = [makeUser()]) {
  const deps = buildAuth(users);
  const login = new Login(
    deps.users,
    deps.sessions,
    deps.tokens,
    deps.hasher,
    deps.clock,
    SESSION_TTL_MS,
  );
  return { ...deps, login };
}

describe('Login', () => {
  it('emite una sesión de 7 días con el usuario sin su hash', async () => {
    const { login, sessions } = build();
    const s = await login.execute({ username: 'admin@prueba.local', password: 'Admin123!' });
    expect(s.expiresAt).toEqual(new Date(NOW.getTime() + SESSION_TTL_MS));
    expect(s.user).toEqual({
      id: 1,
      username: 'admin@prueba.local',
      role: 'admin',
      permissions: expect.any(Array) as string[],
      mustChangePassword: false,
    });
    expect(s.accessToken).toMatch(/^access\|1\|s1\|/);
    expect(sessions.tokens).toHaveLength(1);
  });

  it('normaliza el usuario antes de buscarlo', async () => {
    const { login } = build();
    const s = await login.execute({ username: '  Admin@Prueba.local ', password: 'Admin123!' });
    expect(s.user.username).toBe('admin@prueba.local');
  });

  it('responde lo mismo con usuario inexistente y contraseña mala, comparando en ambos casos', async () => {
    const { login, hasher } = build();
    await expect(login.execute({ username: 'nadie@prueba.local', password: 'x' })).rejects.toThrow(
      code(DomainErrorCode.InvalidCredentials),
    );
    expect(hasher.verifyCalls).toBe(1);
    await expect(
      login.execute({ username: 'admin@prueba.local', password: 'mala' }),
    ).rejects.toThrow(code(DomainErrorCode.InvalidCredentials));
    expect(hasher.verifyCalls).toBe(2);
  });

  it('rechaza a un usuario inactivo como si no existiera', async () => {
    const { login } = build([makeUser({ active: false })]);
    await expect(
      login.execute({ username: 'admin@prueba.local', password: 'Admin123!' }),
    ).rejects.toThrow(code(DomainErrorCode.InvalidCredentials));
  });
});
