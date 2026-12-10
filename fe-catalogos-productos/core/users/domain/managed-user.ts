/** Cuenta vista desde la administración (`GET /users`). Quitar el acceso es desactivar. */
export interface ManagedUser {
  id: number;
  username: string;
  /** Código del rol. */
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  /** ISO 8601 UTC. */
  createdAt: string;
}

export interface NewUser {
  username: string;
  role: string;
}

/** `PATCH /users/:username`: rol, estado o ambos. */
export interface UserChanges {
  role?: string;
  active?: boolean;
}

export interface TemporaryPassword {
  username: string;
  temporaryPassword: string;
}

/** `POST /users`: la API genera la contraseña temporal y la devuelve una sola vez. */
export interface CreatedUser {
  user: ManagedUser;
  temporaryPassword: string;
}

/**
 * Nadie cambia su propio rol, se desactiva ni restablece su propia contraseña por esta vía: la API
 * responde 400. La interfaz no ofrece esas acciones sobre la cuenta de la sesión.
 */
export function isSelf(user: ManagedUser, sessionUsername: string | undefined): boolean {
  return user.username === sessionUsername;
}
