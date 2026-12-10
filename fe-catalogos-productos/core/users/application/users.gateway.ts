import type { Page } from '@/core/shared/domain/table-query';
import type {
  CreatedUser,
  ManagedUser,
  NewUser,
  TemporaryPassword,
  UserChanges,
  UserQuery,
} from '../domain/managed-user';

/** Puerto de salida de la administración de usuarios. */
export interface UsersGateway {
  /** Una página de la lista con búsqueda y orden. */
  search(query: UserQuery): Promise<Page<ManagedUser>>;
  create(user: NewUser): Promise<CreatedUser>;
  update(username: string, changes: UserChanges): Promise<ManagedUser>;
  resetPassword(username: string): Promise<TemporaryPassword>;
}
