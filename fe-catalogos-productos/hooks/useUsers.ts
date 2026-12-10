'use client';

import * as api from '@/lib/api/client';
import { useAsync } from './useAsync';

/** `GET /users` (ADR-018). */
export function useUsers() {
  return useAsync(() => api.getUsers(), []);
}
