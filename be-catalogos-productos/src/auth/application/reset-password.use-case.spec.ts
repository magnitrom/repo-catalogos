import { DomainErrorCode, Permission, Role } from '../../common/enums';
import { buildAuth, makeUser, SequenceRandom, SESSION_TTL_MS } from './auth.test-doubles';
import { AuthenticateRequest } from './authenticate-request.use-case';
import { Login } from './login.use-case';
import { ResetPassword } from './reset-password.use-case';

const err = (c: DomainErrorCode) => expect.objectContaining({ code: c }) as Error;
const FORMAT = /^[A-HJ-NP-Za-km-z2-9]{4}(-[A-HJ-NP-Za-km-z2-9]{4}){3}$/;

async function build() {
  const manager = makeUser({
    id: 2,
    username: 'manager@prueba.local',
    passwordHash: 'hash:Manager123!',
    role: Role.Manager,
    permissions: [Permission.ProductsRead],
  });
  const d = buildAuth([makeUser(), manager]);
  const login = new Login(d.users, d.sessions, d.tokens, d.hasher, d.clock, SESSION_TTL_MS);
  await login.execute({ username: 'manager@prueba.local', password: 'Manager123!' });
  const adminSession = await login.execute({
    username: 'admin@prueba.local',
    password: 'Admin123!',
  });
  const admin = await new AuthenticateRequest(d.sessions, d.tokens).execute({
    token: adminSession.accessToken,
    allowPendingPasswordChange: false,
  });
  const reset = new ResetPassword(
    d.users,
    d.sessions,
    d.hasher,
    d.clock,
    new SequenceRandom([5, 51, 8, 30]),
  );
  return { ...d, reset, admin };
}

describe('ResetPassword', () => {
  it('genera una temporal, marca el cambio obligatorio y revoca todas sus sesiones', async () => {
    const { reset, admin, users, sessions } = await build();
    const r = await reset.execute({ username: ' Manager@Prueba.local', requestedBy: admin });
    expect(r.username).toBe('manager@prueba.local');
    expect(r.temporaryPassword).toMatch(FORMAT);
    expect(users.users.get(2)).toMatchObject({
      passwordHash: `hash:${r.temporaryPassword}`,
      mustChangePassword: true,
    });
    expect(sessions.sessions.get('s1')?.revokedAt).not.toBeNull();
  });

  it('responde USER_NOT_FOUND si el usuario no existe', async () => {
    const { reset, admin } = await build();
    await expect(
      reset.execute({ username: 'nadie@prueba.local', requestedBy: admin }),
    ).rejects.toThrow(err(DomainErrorCode.UserNotFound));
  });

  it('no permite restablecer la propia contraseña por esta vía', async () => {
    const { reset, admin } = await build();
    await expect(
      reset.execute({ username: 'admin@prueba.local', requestedBy: admin }),
    ).rejects.toThrow(err(DomainErrorCode.SelfResetNotAllowed));
  });

  it('desde la consola (sin requestedBy) restablece a cualquiera, incluido un admin', async () => {
    const { reset } = await build();
    await expect(reset.execute({ username: 'admin@prueba.local' })).resolves.toMatchObject({
      username: 'admin@prueba.local',
    });
  });
});
