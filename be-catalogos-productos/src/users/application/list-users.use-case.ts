import type { ManagedUserView } from '../domain/managed-user';
import type { UserAdminRepository } from './user-admin-repository.port';

export class ListUsers {
  constructor(private readonly users: UserAdminRepository) {}

  execute(): Promise<ManagedUserView[]> {
    return this.users.list();
  }
}
