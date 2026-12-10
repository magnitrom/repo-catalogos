import type { CatalogGateway } from './catalog.gateway';
import type { Category, SubCategory } from '../domain/catalog';

/**
 * Casos de uso del catálogo. Categorías y subcategorías casi no cambian: se guardan en memoria
 * durante la sesión (gobernanza 6). Una petición fallida no queda en caché.
 */
export function createCatalogUseCases(gateway: CatalogGateway) {
  let categories: Promise<Category[]> | undefined;
  const subcategories = new Map<string, Promise<SubCategory[]>>();

  return {
    listCategories: (): Promise<Category[]> => {
      categories ??= gateway.listCategories().catch((error: unknown) => {
        categories = undefined;
        throw error;
      });
      return categories;
    },

    listSubcategories: (categoryCode: string): Promise<SubCategory[]> => {
      let entry = subcategories.get(categoryCode);
      if (!entry) {
        entry = gateway.listSubcategories(categoryCode).catch((error: unknown) => {
          subcategories.delete(categoryCode);
          throw error;
        });
        subcategories.set(categoryCode, entry);
      }
      return entry;
    },

    /** Al cerrar sesión: otro usuario no reutiliza lo que pidió el anterior. */
    clearCache: (): void => {
      categories = undefined;
      subcategories.clear();
    },
  };
}

export type CatalogUseCases = ReturnType<typeof createCatalogUseCases>;
