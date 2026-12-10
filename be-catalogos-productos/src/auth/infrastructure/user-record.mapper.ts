import type { Permission } from '../../common/enums';
import type { Prisma } from '../../generated/prisma/client';
import type { UserRecord } from '../domain/user';

/** `include` que trae rol y permisos del usuario en la misma consulta. */
export const USER_WITH_PERMISSIONS = {
  role: { include: { permissions: { include: { permission: true } } } },
} satisfies Prisma.UserInclude;

type UserWithPermissions = Prisma.UserGetPayload<{ include: typeof USER_WITH_PERMISSIONS }>;

export function toUserRecord(user: UserWithPermissions): UserRecord {
  return {
    id: user.id,
    username: user.username,
    passwordHash: user.passwordHash,
    role: user.role.code,
    permissions: user.role.permissions.map((rp) => rp.permission.code as Permission),
    mustChangePassword: user.mustChangePassword,
    active: user.active,
  };
}
