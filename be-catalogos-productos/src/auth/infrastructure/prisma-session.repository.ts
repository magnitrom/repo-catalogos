import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import type {
  ActorLookup,
  RefreshTokenRecord,
  SessionRepository,
} from '../application/session-repository.port';
import { toUserRecord, USER_WITH_PERMISSIONS } from './user-record.mapper';

/** Sesiones y refresh tokens en PostgreSQL; cada escritura compuesta va en una transacción. */
@Injectable()
export class PrismaSessionRepository implements SessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, refreshTokenHash: string, expiresAt: Date): Promise<string> {
    const session = await this.prisma.session.create({
      data: { userId, refreshTokens: { create: { tokenHash: refreshTokenHash, expiresAt } } },
    });
    return session.id;
  }

  async findRefreshToken(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { session: true },
    });
    return (
      token && {
        id: token.id,
        sessionId: token.sessionId,
        userId: token.session.userId,
        expiresAt: token.expiresAt,
        revokedAt: token.revokedAt,
        sessionRevokedAt: token.session.revokedAt,
      }
    );
  }

  rotate(oldTokenId: number, newTokenHash: string, expiresAt: Date, now: Date): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // Revoca solo si seguía vigente: dos refresh simultáneos con el mismo token no rotan los dos.
      const revoked = await tx.refreshToken.updateMany({
        where: { id: oldTokenId, revokedAt: null },
        data: { revokedAt: now },
      });
      if (revoked.count !== 1) return false;
      const old = await tx.refreshToken.findUniqueOrThrow({ where: { id: oldTokenId } });
      const created = await tx.refreshToken.create({
        data: { sessionId: old.sessionId, tokenHash: newTokenHash, expiresAt },
      });
      await tx.refreshToken.update({
        where: { id: oldTokenId },
        data: { replacedById: created.id },
      });
      return true;
    });
  }

  async revokeSession(sessionId: string, now: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.session.updateMany({
        where: { id: sessionId, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.refreshToken.updateMany({
        where: { sessionId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }

  async revokeUserSessions(userId: number, now: Date, exceptSessionId?: string): Promise<void> {
    const where = {
      userId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
    };
    await this.prisma.$transaction([
      this.prisma.refreshToken.updateMany({
        where: { session: where, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.session.updateMany({ where, data: { revokedAt: now } }),
    ]);
  }

  async findActor(sessionId: string, userId: number): Promise<ActorLookup | null> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: { user: { include: USER_WITH_PERMISSIONS } },
    });
    if (!session || session.userId !== userId) return null;
    const { passwordHash: _hash, active, ...view } = toUserRecord(session.user);
    void _hash;
    return { actor: { ...view, sessionId }, active, revoked: session.revokedAt !== null };
  }
}
