import { isSystemRole } from '../domain/role';
import { RoleInUseError, RoleNotFoundError, RoleProtectedError } from '../domain/users.errors';
import type { RoleRepository } from './role-repository.port';

/** Elimina un rol propio sin usuarios (activos o no). */
export class DeleteRole {
  constructor(private readonly roles: RoleRepository) {}

  async execute(code: string): Promise<void> {
    if (isSystemRole(code)) throw new RoleProtectedError();
    const role = await this.roles.findByCode(code);
    if (!role) throw new RoleNotFoundError();
    if (role.userCount > 0) throw new RoleInUseError();
    await this.roles.delete(code);
  }
}
