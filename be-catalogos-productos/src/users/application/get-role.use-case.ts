import type { RoleView } from '../domain/role';
import { RoleNotFoundError } from '../domain/users.errors';
import type { RoleRepository } from './role-repository.port';
import { toRoleView } from './role-view';

export class GetRole {
  constructor(private readonly roles: RoleRepository) {}

  async execute(code: string): Promise<RoleView> {
    const role = await this.roles.findByCode(code);
    if (!role) throw new RoleNotFoundError();
    return toRoleView(role);
  }
}
