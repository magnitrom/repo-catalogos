import type { Clock } from '../../common/application/clock.port';
import type { RandomSource } from '../../common/application/random-source.port';
import { SelfResetNotAllowedError, UserNotFoundError } from '../domain/auth.errors';
import { generateTemporaryPassword } from '../domain/temporary-password';
import type { Actor } from '../domain/user';
import { normalizeUsername } from '../domain/username';
import type { PasswordHasher } from './password-hasher.port';
import type { SessionRepository } from './session-repository.port';
import type { UserRepository } from './user-repository.port';

/**
 * Restablece la contraseña con una temporal de cambio obligatorio (ADR-020). Por endpoint, un admin
 * no puede restablecer la suya (usa change-password); por consola (`requestedBy` ausente) sí.
 */
export class ResetPassword {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
    private readonly random: RandomSource,
  ) {}

  async execute(input: {
    username: string;
    requestedBy?: Actor;
  }): Promise<{ username: string; temporaryPassword: string }> {
    const user = await this.users.findByUsername(normalizeUsername(input.username));
    if (!user) throw new UserNotFoundError();
    if (input.requestedBy?.id === user.id) throw new SelfResetNotAllowedError();

    const temporaryPassword = generateTemporaryPassword((max) => this.random.int(max));
    await this.users.updatePassword(user.id, await this.hasher.hash(temporaryPassword), true);
    await this.sessions.revokeUserSessions(user.id, this.clock.now());
    return { username: user.username, temporaryPassword };
  }
}
