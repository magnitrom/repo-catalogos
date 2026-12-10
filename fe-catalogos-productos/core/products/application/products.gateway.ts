import type { Product, ProductInput } from '../domain/product';

/** Puerto de salida de productos. */
export interface ProductsGateway {
  list(): Promise<Product[]>;
  get(id: number): Promise<Product>;
  create(input: ProductInput): Promise<Product>;
  update(id: number, input: ProductInput): Promise<Product>;
  remove(id: number): Promise<void>;
}
