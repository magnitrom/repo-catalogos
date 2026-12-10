'use client';

import { useServices } from '@/lib/services/ServicesProvider';
import { useAsync } from './useAsync';

/** `GET /roles`. */
export function useRoles() {
  const { roles } = useServices();
  return useAsync(() => roles.listRoles(), [roles]);
}

/** `GET /permissions`: catálogo cerrado de permisos con su descripción. */
export function usePermissions() {
  const { roles } = useServices();
  return useAsync(() => roles.listPermissions(), [roles]);
}
