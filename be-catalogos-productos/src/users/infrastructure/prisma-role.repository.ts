import { Injectable } from '@nestjs/common';
import type { Permission } from '../../common/enums';
import { PrismaErrorCode } from '../../common/enums';
import { isPrismaError } from '../../common/infrastructure/prisma-errors';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import type { RoleRecord, RoleRepository } from '../application/role-repository.port';
import { RoleAlreadyExistsError, RoleInUseError, RoleNotFoundError } from '../domain/users.errors';

const ROLE_WITH_PERMISSIONS = {
  permissions: { include: { permission: true } },
  _count: { select: { users: true } },
} satisfies Prisma.RoleInclude;

type RoleRow = Prisma.RoleGetPayload<{ include: typeof ROLE_WITH_PERMISSIONS }>;

function toRecord(role: RoleRow): RoleRecord {
  return {
    code: role.code,
    name: role.name,
    permissions: role.permissions.map((p) => p.permission.code as Permission),
    userCount: role._count.users,
  };
}

const grants = (permissions: Permission[]) =>
  permissions.map((code) => ({ permission: { connect: { code } } }));

@Injectable()
export class PrismaRoleRepository implements RoleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<RoleRecord[]> {
    const roles = await this.prisma.role.findMany({
      include: ROLE_WITH_PERMISSIONS,
      orderBy: { id: 'asc' },
    });
    return roles.map(toRecord);
  }

  async findByCode(code: string): Promise<RoleRecord | null> {
    const role = await this.prisma.role.findUnique({
      where: { code },
      include: ROLE_WITH_PERMISSIONS,
    });
    return role && toRecord(role);
  }

  async create(role: {
    code: string;
    name: string;
    permissions: Permission[];
  }): Promise<RoleRecord> {
    try {
      return toRecord(
        await this.prisma.role.create({
          data: {
            code: role.code,
            name: role.name,
            permissions: { create: grants(role.permissions) },
          },
          include: ROLE_WITH_PERMISSIONS,
        }),
      );
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueViolation)) throw new RoleAlreadyExistsError();
      throw error;
    }
  }

  async update(
    code: string,
    change: { name: string; permissions: Permission[] },
  ): Promise<RoleRecord> {
    try {
      return toRecord(
        await this.prisma.role.update({
          where: { code },
          data: {
            name: change.name,
            permissions: { deleteMany: {}, create: grants(change.permissions) },
          },
          include: ROLE_WITH_PERMISSIONS,
        }),
      );
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.RecordNotFound)) throw new RoleNotFoundError();
      throw error;
    }
  }

  /** La clave foránea de `users` impide borrar un rol al que se le asignó un usuario en paralelo. */
  async delete(code: string): Promise<void> {
    try {
      await this.prisma.role.delete({ where: { code } });
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.ForeignKeyViolation)) throw new RoleInUseError();
      if (isPrismaError(error, PrismaErrorCode.RecordNotFound)) throw new RoleNotFoundError();
      throw error;
    }
  }
}
