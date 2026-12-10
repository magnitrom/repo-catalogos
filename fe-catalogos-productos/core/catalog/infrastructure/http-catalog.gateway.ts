import { ApiRoute, apiPath } from '@/common/constants';
import type { HttpClient } from '@/core/shared/infrastructure/http-client';
import type { CatalogGateway } from '../application/catalog.gateway';
import type { Category, SubCategory } from '../domain/catalog';

/** Adaptador HTTP del catálogo (contrato, 5.3 y 5.4). */
export class HttpCatalogGateway implements CatalogGateway {
  constructor(private readonly http: HttpClient) {}

  listCategories(): Promise<Category[]> {
    return this.http.get<Category[]>(ApiRoute.Categories);
  }

  listSubcategories(categoryCode: string): Promise<SubCategory[]> {
    return this.http.get<SubCategory[]>(apiPath.subcategories(categoryCode));
  }
}
