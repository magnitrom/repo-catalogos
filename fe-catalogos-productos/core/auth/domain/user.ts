import type { Permission } from '@/common/enums';

/** Usuario de la sesión: respuesta de login, refresh y `GET /auth/me`. */
export interface User {
  id: number;
  username: string;
  /** Código del rol: uno del sistema (`SystemRole`) o uno propio. */
  role: string;
  permissions: Permission[];
  /** Entró con una contraseña temporal: debe cambiarla antes de usar el resto de la API. */
  mustChangePassword: boolean;
}

export interface Credentials {
  username: string;
  password: string;
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}

/** Solo para la interfaz: la API decide en cada petición. */
export function hasPermission(user: User | null, permission: Permission): boolean {
  return user?.permissions.includes(permission) ?? false;
}
