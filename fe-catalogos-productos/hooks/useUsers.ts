'use client';

import { useServices } from '@/lib/services/ServicesProvider';
import { useAsync } from './useAsync';

/** `GET /users`. */
export function useUsers() {
  const { users } = useServices();
  return useAsync(() => users.listUsers(), [users]);
}
