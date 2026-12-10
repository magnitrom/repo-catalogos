'use client';

import type { UserQuery } from '@/core/users/domain/managed-user';
import { useServices } from '@/lib/services/ServicesProvider';
import { useAsync } from './useAsync';
import { useSettledQuery } from './useTableQuery';

/** Una página de `GET /users` con búsqueda y orden. Mientras llega la siguiente, se ve la anterior. */
export function useUsersPage(query: UserQuery) {
  const { users } = useServices();
  const settled = useSettledQuery(query);
  const state = useAsync(() => users.searchUsers(settled), [users, settled]);
  /** `query` es la consulta ya enviada: con ella se escribe «N resultados para…». */
  return { ...state, query: settled };
}
