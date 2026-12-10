import { Injectable } from '@nestjs/common';
import { offsetOf, type Page } from '../../common/domain/page';
import { PrismaErrorCode, Role, SortOrder, UserSortField } from '../../common/enums';
import { toIsoUtc } from '../../common/domain/iso-date';
import { isPrismaError } from '../../common/infrastructure/prisma-errors';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import { escapeLike } from '../../common/infrastructure/sql-like';
import type { Prisma } from '../../generated/prisma/client';
import type { UserAdminRepository, UserListQuery } from '../application/user-admin-repository.port';
import type { ManagedUserView, UserChange } from '../domain/managed-user';
import {
  LastActiveAdminError,
  UnknownRoleError,
  UserAlreadyExistsError,
} from '../domain/users.errors';

const MANAGED_USER = {
  id: true,
  username: true,
  active: true,
  mustChangePassword: true,
  createdAt: true,
  role: { select: { code: true } },
} satisfies Prisma.UserSelect;

type ManagedUserRow = Prisma.UserGetPayload<{ select: typeof MANAGED_USER }>;

function toView(user: ManagedUserRow): ManagedUserView {
  return {
    id: user.id,
    username: user.username,
    role: user.role.code,
    active: user.active,
    mustChangePassword: user.mustChangePassword,
    createdAt: toIsoUtc(user.createdAt),
  };
}

/** Orden de Prisma de cada campo ordenable; el texto del cliente solo elige una clave. */
const SORT_BY: Readonly<
  Record<UserSortField, (order: SortOrder) => Prisma.UserOrderByWithRelationInput>
> = {
  [UserSortField.Id]: (order) => ({ id: order }),
  [UserSortField.Username]: (order) => ({ username: order }),
  [UserSortField.Role]: (order) => ({ role: { code: order } }),
  [UserSortField.Active]: (order) => ({ active: order }),
  [UserSortField.CreatedAt]: (order) => ({ createdAt: order }),
};

const ACTIVE_ADMIN = { active: true, role: { code: Role.Admin } } satisfies Prisma.UserWhereInput;

@Injectable()
export class PrismaUserAdminRepository implements UserAdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: UserListQuery): Promise<Page<ManagedUserView>> {
    const q = query.q?.trim();
    const where: Prisma.UserWhereInput = {
      // `contains` de Prisma no escapa `%` ni `_`; `\` es el escape por defecto de LIKE.
      ...(q && { username: { contains: escapeLike(q), mode: 'insensitive' } }),
      ...(query.role && { role: { code: query.role } }),
      ...(query.active !== undefined && { active: query.active }),
    };
    const { page, pageSize, sort, order } = query.page;
    const [total, users] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: MANAGED_USER,
        orderBy: [SORT_BY[sort](order), { id: order }],
        skip: offsetOf(query.page),
        take: pageSize,
      }),
    ]);
    return { items: users.map(toView), total, page, pageSize };
  }

  async findByUsername(username: string): Promise<ManagedUserView | null> {
    const user = await this.prisma.user.findUnique({ where: { username }, select: MANAGED_USER });
    return user && toView(user);
  }

  async create(user: {
    username: string;
    role: string;
    passwordHash: string;
  }): Promise<ManagedUserView> {
    try {
      return toView(
        await this.prisma.user.create({
          data: {
            username: user.username,
            passwordHash: user.passwordHash,
            mustChangePassword: true,
            role: { connect: { code: user.role } },
          },
          select: MANAGED_USER,
        }),
      );
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueViolation)) throw new UserAlreadyExistsError();
      if (isPrismaError(error, PrismaErrorCode.RecordNotFound)) throw new UnknownRoleError();
      throw error;
    }
  }

  /**
   * Bloquea las filas de los admins activos antes de cambiar: dos admins que se desactivan a la vez
   * se ordenan y el segundo ve que ya no queda otro (Read Committed vuelve a evaluar las filas
   * bloqueadas). Si el cambio deja cero admins activos, la transacción se deshace.
   */
  update(userId: number, change: UserChange): Promise<ManagedUserView> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
        WHERE r.code = ${Role.Admin} AND u.active FOR UPDATE OF u`;
      const user = await tx.user
        .update({
          where: { id: userId },
          data: {
            active: change.active,
            role: change.role === undefined ? undefined : { connect: { code: change.role } },
          },
          select: MANAGED_USER,
        })
        .catch((error: unknown) => {
          if (isPrismaError(error, PrismaErrorCode.RecordNotFound)) throw new UnknownRoleError();
          throw error;
        });
      if ((await tx.user.count({ where: ACTIVE_ADMIN })) === 0) throw new LastActiveAdminError();
      return toView(user);
    });
  }
}
