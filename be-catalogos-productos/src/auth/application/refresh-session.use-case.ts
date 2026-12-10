import type { Clock } from '../../common/application/clock.port';
import { SessionExpiredError } from '../domain/auth.errors';
import { toUserView } from '../domain/user';
import type { IssuedSession } from './issued-session';
import type { SessionRepository } from './session-repository.port';
import type { TokenService } from './token-service.port';
import type { UserRepository } from './user-repository.port';

/**
 * Renueva el access token rotando el refresh (ADR-019). La sesión es absoluta: el refresh nuevo
 * hereda el vencimiento del anterior. Reusar uno ya rotado revoca la sesión entera.
 */
export class RefreshSession {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
  ) {}

  /** @throws SessionExpiredError si falta, no existe, venció, fue reusado o la sesión ya no vale. */
  async execute(refreshToken: string | undefined): Promise<IssuedSession> {
    if (!refreshToken) throw new SessionExpiredError();
    const record = await this.sessions.findRefreshToken(this.tokens.hashRefreshToken(refreshToken));
    if (!record) throw new SessionExpiredError();
    const now = this.clock.now();

    if (record.revokedAt) {
      await this.sessions.revokeSession(record.sessionId, now);
      throw new SessionExpiredError();
    }
    if (record.sessionRevokedAt || record.expiresAt <= now) throw new SessionExpiredError();

    const user = await this.users.findById(record.userId);
    if (!user || !user.active) {
      await this.sessions.revokeSession(record.sessionId, now);
      throw new SessionExpiredError();
    }

    const next = this.tokens.newRefreshToken();
    const rotated = await this.sessions.rotate(record.id, next.hash, record.expiresAt, now);
    if (!rotated) {
      await this.sessions.revokeSession(record.sessionId, now);
      throw new SessionExpiredError();
    }
    const accessToken = await this.tokens.signAccess({
      userId: user.id,
      sessionId: record.sessionId,
    });
    return {
      accessToken,
      refreshToken: next.token,
      expiresAt: record.expiresAt,
      user: toUserView(user),
    };
  }
}
