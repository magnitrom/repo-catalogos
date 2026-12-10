'use client';

import { useServices } from '@/lib/services/ServicesProvider';
import { useAsync } from './useAsync';

/** Listado completo; se pide una vez por pantalla y se recarga tras escribir (gobernanza 6). */
export function useProducts() {
  const { products } = useServices();
  return useAsync(() => products.listProducts(), [products]);
}

export function useProduct(id: number) {
  const { products } = useServices();
  return useAsync(() => products.getProduct(id), [products, id]);
}
