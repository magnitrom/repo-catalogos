import type { Credentials, PasswordChange, User } from '../domain/user';

/** Puerto de salida de la autenticación. La API deja la sesión en cookies httpOnly (ADR-004). */
export interface AuthGateway {
  login(credentials: Credentials): Promise<User>;
  logout(): Promise<void>;
  /** Reconstruye la sesión al recargar; falla con 401 si no hay sesión. */
  me(): Promise<User>;
  changePassword(change: PasswordChange): Promise<void>;
}
