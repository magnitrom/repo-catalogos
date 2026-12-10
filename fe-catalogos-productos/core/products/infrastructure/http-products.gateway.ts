import { ApiRoute, apiPath } from '@/common/constants';
import type { HttpClient } from '@/core/shared/infrastructure/http-client';
import type { ProductsGateway } from '../application/products.gateway';
import type { Product, ProductInput } from '../domain/product';

/** Adaptador HTTP de productos (contrato, 5.5 a 5.9). */
export class HttpProductsGateway implements ProductsGateway {
  constructor(private readonly http: HttpClient) {}

  list(): Promise<Product[]> {
    return this.http.get<Product[]>(ApiRoute.Products);
  }

  get(id: number): Promise<Product> {
    return this.http.get<Product>(apiPath.product(id));
  }

  create(input: ProductInput): Promise<Product> {
    return this.http.post<Product>(ApiRoute.Products, { body: input });
  }

  update(id: number, input: ProductInput): Promise<Product> {
    return this.http.put<Product>(apiPath.product(id), input);
  }

  remove(id: number): Promise<void> {
    return this.http.delete(apiPath.product(id));
  }
}
