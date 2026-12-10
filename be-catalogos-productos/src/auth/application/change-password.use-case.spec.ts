import { DomainErrorCode } from '../../common/enums';
import { buildAuth, makeUser, SESSION_TTL_MS } from './auth.test-doubles';
import { AuthenticateRequest } from './authenticate-request.use-case';
import { ChangePassword } from './change-password.use-case';
import { Login } from './login.use-case';

const err = (c: DomainErrorCode) => expect.objectContaining({ code: c }) as Error;

async function build() {
  const d = buildAuth([makeUser({ mustChangePassword: true })]);
  const login = new Login(d.users, d.sessions, d.tokens, d.hasher, d.clock, SESSION_TTL_MS);
  const credentials = { username: 'admin@prueba.local', password: 'Admin123!' };
  const other = await login.execute(credentials);
  const current = await login.execute(credentials);
  const actor = await new AuthenticateRequest(d.sessions, d.tokens).execute({
    token: current.accessToken,
    allowPendingPasswordChange: true,
  });
  const change = new ChangePassword(d.users, d.sessions, d.hasher, d.clock);
  return { ...d, change, actor, other };
}

describe('ChangePassword', () => {
  it('rechaza una contraseña actual incorrecta', async () => {
    const { change, actor } = await build();
    await expect(
      change.execute(actor, { currentPassword: 'mala', newPassword: 'Nueva1234' }),
    ).rejects.toThrow(err(DomainErrorCode.InvalidCurrentPassword));
  });

  it.each(['corta1', 'sinnumeros', '12345678', `a1${'x'.repeat(71)}`])(
    'rechaza la contraseña débil "%s"',
    async (newPassword) => {
      const { change, actor } = await build();
      await expect(
        change.execute(actor, { currentPassword: 'Admin123!', newPassword }),
      ).rejects.toThrow(err(DomainErrorCode.WeakPassword));
    },
  );

  it('rechaza repetir la contraseña actual', async () => {
    const { change, actor } = await build();
    await expect(
      change.execute(actor, { currentPassword: 'Admin123!', newPassword: 'Admin123!' }),
    ).rejects.toThrow(err(DomainErrorCode.PasswordReused));
  });

  it('guarda la nueva, apaga la marca y revoca las demás sesiones pero no la actual', async () => {
    const { change, actor, users, sessions } = await build();
    await change.execute(actor, { currentPassword: 'Admin123!', newPassword: 'Nueva1234' });
    expect(users.users.get(1)).toMatchObject({
      passwordHash: 'hash:Nueva1234',
      mustChangePassword: false,
    });
    expect(sessions.sessions.get('s1')?.revokedAt).not.toBeNull();
    expect(sessions.sessions.get('s2')?.revokedAt).toBeNull();
  });
});
