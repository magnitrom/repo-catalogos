import { Patterns } from '@/common/constants';
import { normalizeText, stripWhitespace } from '@/common/utils';

/** `GET /products` y `GET /products/:id`. */
export interface Product {
  id: number;
  upcDescription: string | null;
  /** Exactamente 12 dígitos, con ceros iniciales. */
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  /** ISO 8601 UTC. */
  dateAdded: string;
  /** ISO 8601 UTC. */
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** Cuerpo de POST y PUT. La auditoría la fija el servidor (ADR-014). */
export interface ProductInput {
  upcDescription?: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
}

/**
 * Filtra el listado ya cargado por descripción (sin distinguir mayúsculas ni tildes) o por UPC
 * (ignorando los espacios del formato 1-5-5-1). Mejora de uso, no llama a la API (D-12).
 */
export function filterProducts(products: Product[], query: string): Product[] {
  const q = normalizeText(query);
  if (!q) return products;
  const digits = stripWhitespace(q);
  const byUpc = Patterns.Digits.test(digits);
  return products.filter(
    (p) =>
      normalizeText(p.upcDescription ?? '').includes(q) || (byUpc && p.upcCode.includes(digits)),
  );
}
