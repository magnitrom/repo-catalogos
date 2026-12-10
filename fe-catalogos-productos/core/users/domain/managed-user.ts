import { normalizeText } from '@/common/utils';
import type { TableQuery, TableRules } from '@/core/shared/domain/table-query';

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

/** Columnas de la lista por las que se puede ordenar; son también los valores de `?sort=`. */
export const USER_SORT_KEYS = ['username', 'role', 'status', 'added'] as const;
export type UserSortKey = (typeof USER_SORT_KEYS)[number];

/** Nombre visible de un rol a partir de su código (`GET /roles`). */
export type RoleNameOf = (code: string) => string | undefined;

/** Busca por correo o por el nombre del rol, sin distinguir mayúsculas ni tildes. */
export function userMatches(user: ManagedUser, search: string, roleName: RoleNameOf): boolean {
  const q = normalizeText(search);
  if (!q) return true;
  return [user.username, roleName(user.role) ?? user.role].some((value) =>
    normalizeText(value).includes(q),
  );
}

/** Valor de cada columna para ordenar. El estado ordena primero las cuentas activas. */
export function userSortValue(
  user: ManagedUser,
  key: UserSortKey,
  roleName: RoleNameOf,
): string | number {
  switch (key) {
    case 'username':
      return user.username;
    case 'role':
      return roleName(user.role) ?? user.role;
    case 'status':
      return user.active ? 0 : 1;
    case 'added':
      return Date.parse(user.createdAt);
  }
}

/** Búsqueda, orden y página de la lista de usuarios. */
export type UserQuery = TableQuery<UserSortKey>;

/**
 * Reglas en memoria del respaldo del adaptador HTTP. Sin los nombres de los roles a mano, busca y
 * ordena por el código del rol; la API paginada lo hará por el nombre.
 */
export const USER_TABLE_RULES: TableRules<ManagedUser, UserSortKey> = {
  matches: (user, search) => userMatches(user, search, () => undefined),
  sortValue: (user, key) => userSortValue(user, key, () => undefined),
};
