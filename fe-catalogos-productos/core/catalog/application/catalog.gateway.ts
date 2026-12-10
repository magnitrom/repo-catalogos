import type { Category, SubCategory } from '../domain/catalog';

/** Puerto de salida del catálogo (solo lectura). */
export interface CatalogGateway {
  listCategories(): Promise<Category[]>;
  listSubcategories(categoryCode: string): Promise<SubCategory[]>;
}
