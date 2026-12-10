import type { ProductsGateway } from './products.gateway';
import type { Page } from '@/core/shared/domain/table-query';
import type { Product, ProductInput, ProductQuery, ProductScope } from '../domain/product';

/** La descripción vacía se envía como `null`, como la guarda la API. */
function normalizeInput(input: ProductInput): ProductInput {
  const description = input.upcDescription?.trim();
  return {
    upcDescription: description ? description : null,
    upcCode: input.upcCode.trim(),
    categoryCode: input.categoryCode,
    subCategoryCode: input.subCategoryCode,
  };
}

interface ProductsOptions {
  /**
   * Tras crear, editar o borrar. Los conteos del catálogo (`productCount`) cambian con cada
   * escritura y su caché se descarta aquí, no en cada pantalla.
   */
  onWrite?: () => void;
}

/** Casos de uso de productos. */
export function createProductsUseCases(gateway: ProductsGateway, options: ProductsOptions = {}) {
  const written = <T>(result: T): T => {
    options.onWrite?.();
    return result;
  };
  return {
    listProductsIn: (scope: ProductScope): Promise<Product[]> => gateway.listIn(scope),
    searchProducts: (query: ProductQuery): Promise<Page<Product>> => gateway.search(query),
    getProduct: (id: number): Promise<Product> => gateway.get(id),
    createProduct: (input: ProductInput): Promise<Product> =>
      gateway.create(normalizeInput(input)).then(written),
    updateProduct: (id: number, input: ProductInput): Promise<Product> =>
      gateway.update(id, normalizeInput(input)).then(written),
    deleteProduct: (id: number): Promise<void> => gateway.remove(id).then(written),
  };
}

export type ProductsUseCases = ReturnType<typeof createProductsUseCases>;
