import type { Clock } from '../../common/application/clock.port';
import {
  InvalidCurrentPasswordError,
  PasswordReusedError,
  SessionRequiredError,
} from '../domain/auth.errors';
import { assertPasswordPolicy } from '../domain/password-policy';
import type { Actor } from '../domain/user';
import type { PasswordHasher } from './password-hasher.port';
import type { SessionRepository } from './session-repository.port';
import type { UserRepository } from './user-repository.port';

/** Cambio de la propia contraseña (ADR-020). Apaga la marca de temporal y cierra las otras sesiones. */
export class ChangePassword {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
  ) {}

  async execute(
    actor: Actor,
    input: { currentPassword: string; newPassword: string },
  ): Promise<void> {
    const user = await this.users.findById(actor.id);
    if (!user) throw new SessionRequiredError();
    if (!(await this.hasher.verify(input.currentPassword, user.passwordHash))) {
      throw new InvalidCurrentPasswordError();
    }
    assertPasswordPolicy(input.newPassword);
    if (await this.hasher.verify(input.newPassword, user.passwordHash))
      throw new PasswordReusedError();

    await this.users.updatePassword(user.id, await this.hasher.hash(input.newPassword), false);
    await this.sessions.revokeUserSessions(user.id, this.clock.now(), actor.sessionId);
  }
}
