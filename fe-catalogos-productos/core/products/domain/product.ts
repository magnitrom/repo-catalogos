import { Patterns } from '@/common/constants';
import { normalizeText, stripWhitespace } from '@/common/utils';
import type { TableQuery, TableRules } from '@/core/shared/domain/table-query';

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
  return products.filter((p) => productMatches(p, query));
}

/** Regla de búsqueda de un producto: descripción sin tildes ni mayúsculas, o dígitos del UPC. */
export function productMatches(product: Product, query: string): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  const digits = stripWhitespace(q);
  return (
    normalizeText(product.upcDescription ?? '').includes(q) ||
    (Patterns.Digits.test(digits) && product.upcCode.includes(digits))
  );
}

/** Columnas del listado por las que se puede ordenar; son también los valores de `?sort=`. */
export const PRODUCT_SORT_KEYS = [
  'description',
  'upc',
  'category',
  'subcategory',
  'added',
  'updated',
] as const;
export type ProductSortKey = (typeof PRODUCT_SORT_KEYS)[number];

/** Valor de cada columna para ordenar. Sin descripción va al final, en cualquier sentido. */
export function productSortValue(product: Product, key: ProductSortKey): string | number | null {
  switch (key) {
    case 'description':
      return product.upcDescription;
    case 'upc':
      return product.upcCode;
    case 'category':
      return product.categoryCode;
    case 'subcategory':
      return product.subCategoryCode;
    case 'added':
      return Date.parse(product.dateAdded);
    case 'updated':
      return Date.parse(product.updatedDate);
  }
}

/**
 * Productos de una categoría o de una de sus subcategorías: lo que muestra el catálogo. En la API
 * son los filtros `categoryCode` y `subCategoryCode` de `GET /products` (contrato 5.3).
 */
export interface ProductScope {
  categoryCode: string;
  subCategoryCode?: string;
}

/** Si un producto entra en el alcance. */
export function inScope(product: Product, scope: ProductScope): boolean {
  return scope.subCategoryCode
    ? product.subCategoryCode === scope.subCategoryCode
    : product.categoryCode === scope.categoryCode;
}

/** Búsqueda, orden y página del listado de productos. */
export type ProductQuery = TableQuery<ProductSortKey>;

/** Reglas para buscar y ordenar en memoria (maquetación y respaldo del adaptador HTTP). */
export const PRODUCT_TABLE_RULES: TableRules<Product, ProductSortKey> = {
  matches: productMatches,
  sortValue: productSortValue,
};
