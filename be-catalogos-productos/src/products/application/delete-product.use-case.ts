import { ProductNotFoundError } from '../domain/products.errors';
import type { ProductRepository } from './product-repository.port';

/** Borrado físico (ADR-010). */
export class DeleteProduct {
  constructor(private readonly products: ProductRepository) {}

  async execute(id: number): Promise<void> {
    if (!(await this.products.delete(id))) throw new ProductNotFoundError();
  }
}
