import type { Clock } from '../../common/application/clock.port';
import { DUMMY_PASSWORD_HASH } from '../../common/constants';
import { InvalidCredentialsError } from '../domain/auth.errors';
import { toUserView } from '../domain/user';
import { normalizeUsername } from '../domain/username';
import type { IssuedSession } from './issued-session';
import type { PasswordHasher } from './password-hasher.port';
import type { SessionRepository } from './session-repository.port';
import type { TokenService } from './token-service.port';
import type { UserRepository } from './user-repository.port';

/** Inicio de sesión (ADR-001, ADR-007, ADR-019). */
export class Login {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly tokens: TokenService,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
    private readonly sessionTtlMs: number,
  ) {}

  /** @throws InvalidCredentialsError con el mismo mensaje si el usuario no existe, está inactivo o la contraseña no coincide. */
  async execute(input: { username: string; password: string }): Promise<IssuedSession> {
    const user = await this.users.findByUsername(normalizeUsername(input.username));
    // Se compara siempre, también sin usuario, para que el tiempo de respuesta no lo delate.
    const matches = await this.hasher.verify(
      input.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );
    if (!user || !user.active || !matches) throw new InvalidCredentialsError();

    const expiresAt = new Date(this.clock.now().getTime() + this.sessionTtlMs);
    const refresh = this.tokens.newRefreshToken();
    const sessionId = await this.sessions.create(user.id, refresh.hash, expiresAt);
    const accessToken = await this.tokens.signAccess({ userId: user.id, sessionId });
    return { accessToken, refreshToken: refresh.token, expiresAt, user: toUserView(user) };
  }
}
