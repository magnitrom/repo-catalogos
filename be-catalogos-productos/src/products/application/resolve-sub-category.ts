import { assertSubCategoryBelongs } from '../domain/product';
import { UnknownCategoryError, UnknownSubCategoryError } from '../domain/products.errors';
import type { SubCategoryLookup } from './sub-category-lookup.port';

/**
 * Valida la combinación categoría y subcategoría: ambas existen y la subcategoría pertenece a la
 * categoría. Errores 400 con el campo que falla.
 */
export async function assertValidSubCategory(
  catalog: SubCategoryLookup,
  categoryCode: string,
  subCategoryCode: string,
): Promise<void> {
  if (!(await catalog.categoryExists(categoryCode))) throw new UnknownCategoryError();
  const subCategory = await catalog.findSubCategory(subCategoryCode);
  if (!subCategory) throw new UnknownSubCategoryError();
  assertSubCategoryBelongs(subCategory, categoryCode);
}
