import type { NewRole, PermissionInfo, Role, RoleChanges } from '../domain/role';

/** Puerto de salida de roles y permisos. */
export interface RolesGateway {
  list(): Promise<Role[]>;
  listPermissions(): Promise<PermissionInfo[]>;
  create(role: NewRole): Promise<Role>;
  update(code: string, changes: RoleChanges): Promise<Role>;
  remove(code: string): Promise<void>;
}
