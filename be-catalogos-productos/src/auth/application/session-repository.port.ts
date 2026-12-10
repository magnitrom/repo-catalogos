import type { Actor } from '../domain/user';

export interface RefreshTokenRecord {
  id: number;
  sessionId: string;
  userId: number;
  expiresAt: Date;
  revokedAt: Date | null;
  sessionRevokedAt: Date | null;
}

export interface ActorLookup {
  actor: Actor;
  active: boolean;
  revoked: boolean;
}

/** Sesiones y refresh tokens (ADR-019). Cada escritura es atómica. */
export interface SessionRepository {
  /** Crea la sesión con su primer refresh token. @returns id de la sesión. */
  create(userId: number, refreshTokenHash: string, expiresAt: Date): Promise<string>;
  findRefreshToken(tokenHash: string): Promise<RefreshTokenRecord | null>;
  /**
   * Revoca el token viejo y crea el nuevo en la misma sesión, solo si el viejo seguía vigente.
   * @returns `false` si otro pedido ya lo había rotado (se trata como reuso).
   */
  rotate(oldTokenId: number, newTokenHash: string, expiresAt: Date, now: Date): Promise<boolean>;
  /** Revoca la sesión y todos sus refresh tokens. */
  revokeSession(sessionId: string, now: Date): Promise<void>;
  revokeUserSessions(userId: number, now: Date, exceptSessionId?: string): Promise<void>;
  /** Usuario con rol y permisos y el estado de la sesión, en una sola lectura. */
  findActor(sessionId: string, userId: number): Promise<ActorLookup | null>;
}
