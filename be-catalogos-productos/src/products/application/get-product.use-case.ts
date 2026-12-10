import type { ProductRecord } from '../domain/product';
import { ProductNotFoundError } from '../domain/products.errors';
import type { ProductRepository } from './product-repository.port';

export class GetProduct {
  constructor(private readonly products: ProductRepository) {}

  async execute(id: number): Promise<ProductRecord> {
    const product = await this.products.findById(id);
    if (!product) throw new ProductNotFoundError();
    return product;
  }
}
