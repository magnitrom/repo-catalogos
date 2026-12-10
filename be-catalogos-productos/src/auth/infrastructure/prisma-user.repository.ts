import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import type { UserRepository } from '../application/user-repository.port';
import type { UserRecord } from '../domain/user';
import { toUserRecord, USER_WITH_PERMISSIONS } from './user-record.mapper';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUsername(username: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({
      where: { username },
      include: USER_WITH_PERMISSIONS,
    });
    return user && toUserRecord(user);
  }

  async findById(userId: number): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: USER_WITH_PERMISSIONS,
    });
    return user && toUserRecord(user);
  }

  async updatePassword(
    userId: number,
    passwordHash: string,
    mustChangePassword: boolean,
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword },
    });
  }
}
