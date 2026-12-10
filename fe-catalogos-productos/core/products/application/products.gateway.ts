import type { Page } from '@/core/shared/domain/table-query';
import type { Product, ProductInput, ProductQuery, ProductScope } from '../domain/product';

/** Puerto de salida de productos. */
export interface ProductsGateway {
  /** Todos los productos de una categoría o subcategoría, ordenados por descripción. */
  listIn(scope: ProductScope): Promise<Product[]>;
  /** Una página del listado con búsqueda y orden. */
  search(query: ProductQuery): Promise<Page<Product>>;
  get(id: number): Promise<Product>;
  create(input: ProductInput): Promise<Product>;
  update(id: number, input: ProductInput): Promise<Product>;
  remove(id: number): Promise<void>;
}
