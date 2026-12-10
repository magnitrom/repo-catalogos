'use client';

import * as api from '@/lib/api/client';
import { useAsync } from './useAsync';

/** Listado completo; se pide una vez por pantalla y se recarga tras escribir (gobernanza 6). */
export function useProducts() {
  return useAsync(() => api.getProducts(), []);
}

export function useProduct(id: number) {
  return useAsync(() => api.getProduct(id), [id]);
}
