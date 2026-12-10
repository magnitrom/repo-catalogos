import { UserNotFoundError } from '../../auth/domain/auth.errors';
import { normalizeUsername } from '../../auth/domain/username';
import type { ManagedUserView } from '../domain/managed-user';
import type { UserAdminRepository } from './user-admin-repository.port';

export class GetUser {
  constructor(private readonly users: UserAdminRepository) {}

  async execute(username: string): Promise<ManagedUserView> {
    const user = await this.users.findByUsername(normalizeUsername(username));
    if (!user) throw new UserNotFoundError();
    return user;
  }
}
