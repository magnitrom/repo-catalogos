import type { Permission } from '../../common/enums';

/** Usuario tal como lo ve el Front (`User` del contrato). */
export interface UserView {
  id: number;
  username: string;
  /** Código del rol. Puede ser un rol del sistema (`Role`) o uno creado por la API. */
  role: string;
  permissions: Permission[];
  mustChangePassword: boolean;
}

/** Usuario autenticado en la petición en curso, con su sesión. */
export interface Actor extends UserView {
  sessionId: string;
}

/** Usuario como lo guarda la base, con lo necesario para autenticarlo. */
export interface UserRecord extends UserView {
  passwordHash: string;
  active: boolean;
}

export function toUserView(user: UserRecord): UserView {
  const { id, username, role, permissions, mustChangePassword } = user;
  return { id, username, role, permissions, mustChangePassword };
}
