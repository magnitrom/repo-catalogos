import { DomainErrorCode, Permission, Role } from '../../common/enums';
import { buildAuth, makeUser, SESSION_TTL_MS } from './auth.test-doubles';
import { AuthenticateRequest } from './authenticate-request.use-case';
import { Login } from './login.use-case';
import { Logout } from './logout.use-case';

const err = (c: DomainErrorCode) => expect.objectContaining({ code: c }) as Error;
const manager = makeUser({
  id: 2,
  username: 'manager@prueba.local',
  passwordHash: 'hash:Manager123!',
  role: Role.Manager,
  permissions: [Permission.ProductsRead, Permission.CatalogRead],
});

async function build(user = manager) {
  const d = buildAuth([user]);
  const login = new Login(d.users, d.sessions, d.tokens, d.hasher, d.clock, SESSION_TTL_MS);
  const auth = new AuthenticateRequest(d.sessions, d.tokens);
  const password = user.passwordHash.replace('hash:', '');
  const { accessToken } = await login.execute({ username: user.username, password });
  return { ...d, auth, accessToken, logout: new Logout(d.sessions, d.tokens, d.clock) };
}

describe('AuthenticateRequest', () => {
  it('devuelve el actor con su rol y permisos leídos en esa petición', async () => {
    const { auth, accessToken } = await build();
    const actor = await auth.execute({
      token: accessToken,
      permission: Permission.ProductsRead,
      allowPendingPasswordChange: false,
    });
    expect(actor).toMatchObject({ id: 2, role: 'manager', sessionId: 's1' });
  });

  it('sin token pide iniciar sesión; con token inválido también', async () => {
    const { auth } = await build();
    await expect(
      auth.execute({ token: undefined, allowPendingPasswordChange: false }),
    ).rejects.toThrow(err(DomainErrorCode.SessionRequired));
    await expect(auth.execute({ token: 'abc', allowPendingPasswordChange: false })).rejects.toThrow(
      err(DomainErrorCode.SessionRequired),
    );
  });

  it('con token vencido informa que la sesión expiró', async () => {
    const { auth, accessToken, clock } = await build();
    clock.advance(15 * 60_000);
    await expect(
      auth.execute({ token: accessToken, allowPendingPasswordChange: false }),
    ).rejects.toThrow(err(DomainErrorCode.SessionExpired));
  });

  it('con la sesión revocada, el usuario desactivado o borrado pide iniciar sesión', async () => {
    const revoked = await build();
    await revoked.logout.execute(revoked.accessToken);
    await expect(
      revoked.auth.execute({ token: revoked.accessToken, allowPendingPasswordChange: false }),
    ).rejects.toThrow(err(DomainErrorCode.SessionRequired));

    const inactive = await build();
    inactive.users.users.get(2)!.active = false;
    await expect(
      inactive.auth.execute({ token: inactive.accessToken, allowPendingPasswordChange: false }),
    ).rejects.toThrow(err(DomainErrorCode.SessionRequired));

    const deleted = await build();
    deleted.users.users.delete(2);
    await expect(
      deleted.auth.execute({ token: deleted.accessToken, allowPendingPasswordChange: false }),
    ).rejects.toThrow(err(DomainErrorCode.SessionRequired));
  });

  it('sin el permiso responde PERMISSION_DENIED', async () => {
    const { auth, accessToken } = await build();
    await expect(
      auth.execute({
        token: accessToken,
        permission: Permission.ProductsCreate,
        allowPendingPasswordChange: false,
      }),
    ).rejects.toThrow(err(DomainErrorCode.PermissionDenied));
  });

  it('con contraseña temporal solo deja pasar las rutas permitidas, antes de mirar el permiso', async () => {
    const { auth, accessToken } = await build({ ...manager, mustChangePassword: true });
    await expect(
      auth.execute({
        token: accessToken,
        permission: Permission.ProductsRead,
        allowPendingPasswordChange: false,
      }),
    ).rejects.toThrow(err(DomainErrorCode.PasswordChangeRequired));
    await expect(
      auth.execute({
        token: accessToken,
        permission: Permission.ProductsCreate,
        allowPendingPasswordChange: false,
      }),
    ).rejects.toThrow(err(DomainErrorCode.PasswordChangeRequired));
    await expect(
      auth.execute({ token: accessToken, allowPendingPasswordChange: true }),
    ).resolves.toMatchObject({ mustChangePassword: true });
  });
});
