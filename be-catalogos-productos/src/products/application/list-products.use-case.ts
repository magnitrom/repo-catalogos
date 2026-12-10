import type { ProductRecord } from '../domain/product';
import type { ProductRepository } from './product-repository.port';

export class ListProducts {
  constructor(private readonly products: ProductRepository) {}

  execute(): Promise<ProductRecord[]> {
    return this.products.list();
  }
}
