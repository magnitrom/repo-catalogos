import type { ManagedUserView, UserChange } from '../domain/managed-user';

/** Cuentas vistas por quien las administra. */
export interface UserAdminRepository {
  list(): Promise<ManagedUserView[]>;
  /** @param username ya normalizado. */
  findByUsername(username: string): Promise<ManagedUserView | null>;
  /**
   * Crea la cuenta con contraseña temporal de cambio obligatorio.
   * @throws UserAlreadyExistsError si el usuario ya existe (también si se creó en paralelo).
   */
  create(user: { username: string; role: string; passwordHash: string }): Promise<ManagedUserView>;
  /**
   * Aplica el cambio de rol o de estado. En la misma transacción comprueba que siga habiendo al
   * menos un admin activo; si no, no aplica nada.
   * @throws LastActiveAdminError
   */
  update(userId: number, change: UserChange): Promise<ManagedUserView>;
}
