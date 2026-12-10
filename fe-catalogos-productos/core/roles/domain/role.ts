import { Permission } from '@/common/enums';

/** `GET /roles`. */
export interface Role {
  code: string;
  name: string;
  permissions: Permission[];
  /** `admin` y `manager`: no se editan ni se eliminan. */
  system: boolean;
  userCount: number;
}

/** `GET /permissions`: catálogo cerrado; la descripción la escribe la API. */
export interface PermissionInfo {
  code: Permission;
  description: string;
}

export interface NewRole {
  code: string;
  name: string;
  permissions: Permission[];
}

export interface RoleChanges {
  name: string;
  permissions: Permission[];
}

/** Solo el rol `admin` los tiene; la API rechaza asignarlos a un rol propio (400). */
export const ADMIN_ONLY_PERMISSIONS: readonly Permission[] = [
  Permission.UsersManage,
  Permission.RolesManage,
  Permission.UsersResetPassword,
];

export const isAdminOnly = (permission: Permission): boolean =>
  ADMIN_ONLY_PERMISSIONS.includes(permission);

export const canEditRole = (role: Role): boolean => !role.system;

/** La API responde 409 si el rol tiene usuarios y 400 si es del sistema. */
export const canDeleteRole = (role: Role): boolean => !role.system && role.userCount === 0;

/** Recurso de un permiso `recurso:acción`. */
export type PermissionResource = 'products' | 'catalog' | 'users' | 'roles';

export const resourceOf = (permission: Permission): PermissionResource =>
  permission.split(':')[0] as PermissionResource;

/** Agrupa los permisos por recurso conservando el orden en que llegan. */
export function groupByResource<T extends { code: Permission }>(
  items: T[],
): { resource: PermissionResource; items: T[] }[] {
  const groups = new Map<PermissionResource, T[]>();
  for (const item of items) {
    const resource = resourceOf(item.code);
    groups.set(resource, [...(groups.get(resource) ?? []), item]);
  }
  return [...groups].map(([resource, list]) => ({ resource, items: list }));
}
