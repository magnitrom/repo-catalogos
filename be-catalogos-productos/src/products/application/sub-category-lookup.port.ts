import type { SubCategoryRef } from '../domain/product';

/** Consulta del catálogo que necesitan las reglas de productos. */
export interface SubCategoryLookup {
  findSubCategory(code: string): Promise<SubCategoryRef | null>;
  categoryExists(code: string): Promise<boolean>;
}
