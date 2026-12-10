import type { RoleView } from '../domain/role';
import type { RoleRepository } from './role-repository.port';
import { toRoleView } from './role-view';

export class ListRoles {
  constructor(private readonly roles: RoleRepository) {}

  async execute(): Promise<RoleView[]> {
    return (await this.roles.list()).map(toRoleView);
  }
}
