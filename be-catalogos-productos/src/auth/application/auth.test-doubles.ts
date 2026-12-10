import type { Clock } from '../../common/application/clock.port';
import type { RandomSource } from '../../common/application/random-source.port';
import { Permission, Role, TokenStatus } from '../../common/enums';
import type { Actor, UserRecord } from '../domain/user';
import type { PasswordHasher } from './password-hasher.port';
import type { ActorLookup, RefreshTokenRecord, SessionRepository } from './session-repository.port';
import type { AccessVerification, TokenService } from './token-service.port';
import type { UserRepository } from './user-repository.port';

/** Dobles en memoria para las pruebas de los casos de uso de `auth`. No se compilan a `dist`. */

export const NOW = new Date('2026-12-09T12:00:00Z');
export const SESSION_TTL_MS = 7 * 86_400_000;
export const ACCESS_TTL_MS = 15 * 60_000;

export class FixedClock implements Clock {
  constructor(public current: Date = NOW) {}
  now(): Date {
    return this.current;
  }
  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

export const fakeHasher: PasswordHasher & { verifyCalls: number } = {
  verifyCalls: 0,
  hash: (plain) => Promise.resolve(`hash:${plain}`),
  verify(plain, hash) {
    this.verifyCalls++;
    return Promise.resolve(hash === `hash:${plain}`);
  },
};

export class SequenceRandom implements RandomSource {
  private i = 0;
  constructor(private readonly values: number[]) {}
  int(maxExclusive: number): number {
    const v = this.values[this.i++ % this.values.length] ?? 0;
    return v % maxExclusive;
  }
}

export function makeUser(overrides: Partial<UserRecord> = {}): UserRecord {
  return {
    id: 1,
    username: 'admin@prueba.local',
    passwordHash: 'hash:Admin123!',
    role: Role.Admin,
    permissions: Object.values(Permission),
    mustChangePassword: false,
    active: true,
    ...overrides,
  };
}

export class InMemoryUserRepository implements UserRepository {
  readonly users = new Map<number, UserRecord>();
  constructor(users: UserRecord[] = []) {
    users.forEach((u) => this.users.set(u.id, { ...u }));
  }
  findByUsername(username: string): Promise<UserRecord | null> {
    return Promise.resolve([...this.users.values()].find((u) => u.username === username) ?? null);
  }
  findById(userId: number): Promise<UserRecord | null> {
    return Promise.resolve(this.users.get(userId) ?? null);
  }
  updatePassword(userId: number, passwordHash: string, mustChangePassword: boolean): Promise<void> {
    const user = this.users.get(userId);
    if (user) Object.assign(user, { passwordHash, mustChangePassword });
    return Promise.resolve();
  }
}

interface StoredToken extends RefreshTokenRecord {
  hash: string;
}

export class InMemorySessionRepository implements SessionRepository {
  readonly sessions = new Map<string, { userId: number; revokedAt: Date | null }>();
  readonly tokens: StoredToken[] = [];
  private nextSession = 1;

  constructor(private readonly users: InMemoryUserRepository) {}

  create(userId: number, refreshTokenHash: string, expiresAt: Date): Promise<string> {
    const sessionId = `s${this.nextSession++}`;
    this.sessions.set(sessionId, { userId, revokedAt: null });
    this.addToken(sessionId, userId, refreshTokenHash, expiresAt);
    return Promise.resolve(sessionId);
  }

  findRefreshToken(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const t = this.tokens.find((x) => x.hash === tokenHash);
    if (!t) return Promise.resolve(null);
    const session = this.sessions.get(t.sessionId);
    return Promise.resolve({ ...t, sessionRevokedAt: session?.revokedAt ?? null });
  }

  rotate(oldTokenId: number, newTokenHash: string, expiresAt: Date, now: Date): Promise<boolean> {
    const old = this.tokens.find((x) => x.id === oldTokenId);
    if (!old || old.revokedAt) return Promise.resolve(false);
    old.revokedAt = now;
    this.addToken(old.sessionId, old.userId, newTokenHash, expiresAt);
    return Promise.resolve(true);
  }

  revokeSession(sessionId: string, now: Date): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (session && !session.revokedAt) session.revokedAt = now;
    this.tokens
      .filter((t) => t.sessionId === sessionId && !t.revokedAt)
      .forEach((t) => (t.revokedAt = now));
    return Promise.resolve();
  }

  async revokeUserSessions(userId: number, now: Date, exceptSessionId?: string): Promise<void> {
    for (const [id, s] of this.sessions) {
      if (s.userId === userId && id !== exceptSessionId) await this.revokeSession(id, now);
    }
  }

  async findActor(sessionId: string, userId: number): Promise<ActorLookup | null> {
    const session = this.sessions.get(sessionId);
    const user = await this.users.findById(userId);
    if (!session || !user || session.userId !== userId) return null;
    const { passwordHash: _hash, active, ...view } = user;
    void _hash;
    const actor: Actor = { ...view, sessionId };
    return { actor, active, revoked: session.revokedAt !== null };
  }

  private addToken(sessionId: string, userId: number, hash: string, expiresAt: Date): void {
    this.tokens.push({
      id: this.tokens.length + 1,
      sessionId,
      userId,
      hash,
      expiresAt,
      revokedAt: null,
      sessionRevokedAt: null,
    });
  }
}

/** Tokens legibles: `access|<userId>|<sessionId>|<venceMs>` y `refresh-<n>` con hash `h(refresh-<n>)`. */
export class FakeTokenService implements TokenService {
  private next = 1;
  constructor(private readonly clock: FixedClock) {}

  signAccess(claims: { userId: number; sessionId: string }): Promise<string> {
    const exp = this.clock.now().getTime() + ACCESS_TTL_MS;
    return Promise.resolve(`access|${claims.userId}|${claims.sessionId}|${exp}`);
  }

  verifyAccess(token: string): Promise<AccessVerification> {
    const [kind, userId, sessionId, exp] = token.split('|');
    if (kind !== 'access' || !userId || !sessionId || !exp) {
      return Promise.resolve({ status: TokenStatus.Invalid });
    }
    const status =
      Number(exp) <= this.clock.now().getTime() ? TokenStatus.Expired : TokenStatus.Valid;
    return Promise.resolve({ status, userId: Number(userId), sessionId });
  }

  newRefreshToken(): { token: string; hash: string } {
    const token = `refresh-${this.next++}`;
    return { token, hash: this.hashRefreshToken(token) };
  }

  hashRefreshToken(token: string): string {
    return `h(${token})`;
  }
}

export function buildAuth(users: UserRecord[] = [makeUser()]) {
  const clock = new FixedClock();
  const userRepo = new InMemoryUserRepository(users);
  const sessions = new InMemorySessionRepository(userRepo);
  const tokens = new FakeTokenService(clock);
  fakeHasher.verifyCalls = 0;
  return { clock, users: userRepo, sessions, tokens, hasher: fakeHasher };
}
