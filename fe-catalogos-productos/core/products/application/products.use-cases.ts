import type { ProductsGateway } from './products.gateway';
import type { Product, ProductInput } from '../domain/product';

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

/** Casos de uso de productos. */
export function createProductsUseCases(gateway: ProductsGateway) {
  return {
    listProducts: (): Promise<Product[]> => gateway.list(),
    getProduct: (id: number): Promise<Product> => gateway.get(id),
    createProduct: (input: ProductInput): Promise<Product> => gateway.create(normalizeInput(input)),
    updateProduct: (id: number, input: ProductInput): Promise<Product> =>
      gateway.update(id, normalizeInput(input)),
    deleteProduct: (id: number): Promise<void> => gateway.remove(id),
  };
}

export type ProductsUseCases = ReturnType<typeof createProductsUseCases>;
