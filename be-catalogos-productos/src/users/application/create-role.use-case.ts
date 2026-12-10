import { assignablePermissions, isSystemRole, type RoleView } from '../domain/role';
import { RoleAlreadyExistsError } from '../domain/users.errors';
import type { RoleRepository } from './role-repository.port';
import { toRoleView } from './role-view';

/** Crea un rol propio. Su código es la clave y no cambia; no puede usar el de un rol del sistema. */
export class CreateRole {
  constructor(private readonly roles: RoleRepository) {}

  async execute(input: { code: string; name: string; permissions: string[] }): Promise<RoleView> {
    const permissions = assignablePermissions(input.permissions);
    if (isSystemRole(input.code) || (await this.roles.findByCode(input.code))) {
      throw new RoleAlreadyExistsError();
    }
    return toRoleView(await this.roles.create({ ...input, permissions }));
  }
}
