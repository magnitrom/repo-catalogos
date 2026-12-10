/** Usuario como lo ve quien administra cuentas. Nunca incluye la contraseña ni su hash. */
export interface ManagedUserView {
  id: number;
  username: string;
  /** Código del rol. */
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  /** `YYYY-MM-DDTHH:mm:ssZ`. */
  createdAt: string;
}

/** Cambios que admite `PATCH /users/:username`; lo que no viene no cambia. */
export interface UserChange {
  role?: string;
  active?: boolean;
}
