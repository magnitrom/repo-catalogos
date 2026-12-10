import { assignablePermissions, isSystemRole, type RoleView } from '../domain/role';
import { RoleNotFoundError, RoleProtectedError } from '../domain/users.errors';
import type { RoleRepository } from './role-repository.port';
import { toRoleView } from './role-view';

/** Reemplaza nombre y permisos de un rol propio. Aplica en la petición siguiente de sus usuarios. */
export class UpdateRole {
  constructor(private readonly roles: RoleRepository) {}

  async execute(code: string, input: { name: string; permissions: string[] }): Promise<RoleView> {
    if (isSystemRole(code)) throw new RoleProtectedError();
    const permissions = assignablePermissions(input.permissions);
    if (!(await this.roles.findByCode(code))) throw new RoleNotFoundError();
    return toRoleView(await this.roles.update(code, { name: input.name, permissions }));
  }
}
