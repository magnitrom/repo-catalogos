import type {
  CreatedUser,
  ManagedUser,
  NewUser,
  TemporaryPassword,
  UserChanges,
} from '../domain/managed-user';

/** Puerto de salida de la administración de usuarios. */
export interface UsersGateway {
  list(): Promise<ManagedUser[]>;
  create(user: NewUser): Promise<CreatedUser>;
  update(username: string, changes: UserChanges): Promise<ManagedUser>;
  resetPassword(username: string): Promise<TemporaryPassword>;
}
