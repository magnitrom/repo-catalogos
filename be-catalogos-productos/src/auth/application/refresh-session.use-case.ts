import type { Clock } from '../../common/application/clock.port';
import { AuthSettings } from '../../common/constants';
import { SessionExpiredError } from '../domain/auth.errors';
import { toUserView } from '../domain/user';
import type { IssuedSession } from './issued-session';
import type { SessionRepository } from './session-repository.port';
import type { TokenService } from './token-service.port';
import type { UserRepository } from './user-repository.port';

/**
 * Renueva el access token rotando el refresh (ADR-019). La sesión es absoluta: el refresh nuevo
 * hereda el vencimiento del anterior. Reusar uno ya rotado revoca la sesión entera, salvo dentro de
 * `RefreshReuseGraceMs`: ahí es otra pestaña que renovó a la vez y solo recibe 401.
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
      if (!this.isConcurrentRefresh(record.revokedAt, now)) {
        await this.sessions.revokeSession(record.sessionId, now);
      }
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
    // Otra petición lo rotó en este mismo instante: es la misma persona, no un reuso.
    if (!rotated) throw new SessionExpiredError();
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

  /** Reuso dentro de la gracia: otra pestaña renovó con la misma cookie hace un momento. */
  private isConcurrentRefresh(revokedAt: Date, now: Date): boolean {
    return now.getTime() - revokedAt.getTime() < AuthSettings.RefreshReuseGraceMs;
  }
}
