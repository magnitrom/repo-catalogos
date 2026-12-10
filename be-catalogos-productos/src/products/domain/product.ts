import { SubCategoryMismatchError } from './products.errors';

/** Producto como lo guarda la base, con la categoría derivada de su subcategoría. */
export interface ProductRecord {
  id: number;
  upcDescription: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

/** Campos editables que envía el cliente (POST y PUT). La auditoría la pone el servidor. */
export interface ProductInput {
  upcDescription?: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
}

/** PATCH: cualquier subconjunto; lo que no viene no cambia. */
export type ProductPatch = Partial<ProductInput>;

/** Subcategoría con el código de la categoría a la que pertenece. */
export interface SubCategoryRef {
  code: string;
  categoryCode: string;
}

/** Descripción sin espacios alrededor; vacía, solo espacios o ausente → `null`. */
export function normalizeDescription(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** @throws SubCategoryMismatchError si la subcategoría es de otra categoría. */
export function assertSubCategoryBelongs(subCategory: SubCategoryRef, categoryCode: string): void {
  if (subCategory.categoryCode !== categoryCode) throw new SubCategoryMismatchError();
}
