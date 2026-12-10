import type { Page } from '../../common/domain/page';
import type { ManagedUserView } from '../domain/managed-user';
import type { UserAdminRepository, UserListQuery } from './user-admin-repository.port';

export class ListUsers {
  constructor(private readonly users: UserAdminRepository) {}

  execute(query: UserListQuery): Promise<Page<ManagedUserView>> {
    return this.users.list(query);
  }
}
