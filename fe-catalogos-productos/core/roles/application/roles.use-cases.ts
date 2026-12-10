import type { Permission } from '@/common/enums';
import type { RolesGateway } from './roles.gateway';
import type { PermissionInfo, Role } from '../domain/role';

/** Casos de uso de roles. Los del sistema van primero; después, los propios por nombre. */
export function createRolesUseCases(gateway: RolesGateway) {
  return {
    listRoles: async (): Promise<Role[]> =>
      (await gateway.list()).sort(
        (a, b) => Number(b.system) - Number(a.system) || a.name.localeCompare(b.name),
      ),

    listPermissions: (): Promise<PermissionInfo[]> => gateway.listPermissions(),

    createRole: (code: string, name: string, permissions: Permission[]): Promise<Role> =>
      gateway.create({ code: code.trim(), name: name.trim(), permissions }),

    updateRole: (code: string, name: string, permissions: Permission[]): Promise<Role> =>
      gateway.update(code, { name: name.trim(), permissions }),

    deleteRole: (code: string): Promise<void> => gateway.remove(code),
  };
}

export type RolesUseCases = ReturnType<typeof createRolesUseCases>;
