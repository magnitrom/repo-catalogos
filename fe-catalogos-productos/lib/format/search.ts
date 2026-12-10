import type { Product } from '@/lib/contracts/types';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/**
 * Filtra el listado ya cargado por descripción (sin distinguir mayúsculas ni tildes) o por UPC
 * (ignorando los espacios del formato 1-5-5-1). Mejora de uso, no llama a la API (D-12).
 */
export function filterProducts(products: Product[], query: string): Product[] {
  const q = normalize(query);
  if (!q) return products;
  const digits = q.replace(/\s+/g, '');
  return products.filter(
    (p) =>
      normalize(p.upcDescription ?? '').includes(q) ||
      (/^\d+$/.test(digits) && p.upcCode.includes(digits)),
  );
}
