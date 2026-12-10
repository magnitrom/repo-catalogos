import { ADMIN_ONLY_PERMISSIONS } from '../../common/constants';
import { Permission, Role } from '../../common/enums';
import { AdminOnlyPermissionError, UnknownPermissionError } from './users.errors';

export interface PermissionView {
  code: Permission;
  description: string;
}

/** Rol como lo ve el Front. `system` marca `admin` y `manager`: no se editan ni se eliminan. */
export interface RoleView {
  code: string;
  name: string;
  permissions: Permission[];
  system: boolean;
  /** Usuarios con este rol, activos o no. */
  userCount: number;
}

const SYSTEM_ROLES: ReadonlySet<string> = new Set<string>(Object.values(Role));
const KNOWN_PERMISSIONS: ReadonlySet<string> = new Set<string>(Object.values(Permission));
const ADMIN_ONLY: ReadonlySet<string> = new Set<string>(ADMIN_ONLY_PERMISSIONS);

export function isSystemRole(code: string): boolean {
  return SYSTEM_ROLES.has(code);
}

/**
 * Permisos que puede recibir un rol propio: al menos uno, todos del catálogo y ninguno exclusivo de
 * `admin`. Devuelve la lista sin repetidos.
 */
export function assignablePermissions(codes: readonly string[]): Permission[] {
  const unique = [...new Set(codes)];
  if (unique.length === 0 || unique.some((code) => !KNOWN_PERMISSIONS.has(code))) {
    throw new UnknownPermissionError();
  }
  if (unique.some((code) => ADMIN_ONLY.has(code))) throw new AdminOnlyPermissionError();
  return unique as Permission[];
}
