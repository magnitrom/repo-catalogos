import type { UserRecord } from '../domain/user';

/** Lectura y cambio de credenciales de usuarios. */
export interface UserRepository {
  /** @param username ya normalizado. */
  findByUsername(username: string): Promise<UserRecord | null>;
  findById(userId: number): Promise<UserRecord | null>;
  updatePassword(userId: number, passwordHash: string, mustChangePassword: boolean): Promise<void>;
}
