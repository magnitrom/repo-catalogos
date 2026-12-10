import type { Page } from '../../common/domain/page';
import type { ProductRecord } from '../domain/product';
import { parseProductSearch } from '../domain/product-search';
import type { ProductListQuery, ProductRepository } from './product-repository.port';

/** Lo que pide el listado: el texto de búsqueda tal como llega, filtros y página. */
export type ProductListInput = Omit<ProductListQuery, 'search'> & { q?: string };

export class ListProducts {
  constructor(private readonly products: ProductRepository) {}

  execute({ q, ...query }: ProductListInput): Promise<Page<ProductRecord>> {
    return this.products.list({ ...query, search: parseProductSearch(q) });
  }
}
