import { API_MAX_PAGE_SIZE, ApiListParam, ApiRoute, apiPath } from '@/common/constants';
import { SortDirection } from '@/common/enums';
import { pageCount } from '@/core/shared/domain/table-query';
import type { Page } from '@/core/shared/domain/table-query';
import type { HttpClient } from '@/core/shared/infrastructure/http-client';
import { listQueryString, readPage } from '@/core/shared/infrastructure/paged-list';
import type { ApiSortFields } from '@/core/shared/infrastructure/paged-list';
import type { ProductsGateway } from '../application/products.gateway';
import { PRODUCT_TABLE_RULES } from '../domain/product';
import type {
  Product,
  ProductInput,
  ProductQuery,
  ProductScope,
  ProductSortKey,
} from '../domain/product';

/** Columna del listado → campo del contrato para `?sort=`. */
const SORT_FIELDS: ApiSortFields<ProductSortKey> = {
  description: { field: 'upcDescription' },
  upc: { field: 'upcCode' },
  category: { field: 'categoryCode' },
  subcategory: { field: 'subCategoryCode' },
  added: { field: 'dateAdded' },
  updated: { field: 'updatedDate' },
};

/** Adaptador HTTP de productos (contrato, 5.5 a 5.9). */
export class HttpProductsGateway implements ProductsGateway {
  constructor(private readonly http: HttpClient) {}

  /**
   * Recorre las páginas del filtro hasta tenerlo entero. Una subcategoría cabe en una página de
   * 100; una categoría grande pide las que falten en paralelo.
   */
  async listIn(scope: ProductScope): Promise<Product[]> {
    const pageOf = (page: number) => {
      const params = new URLSearchParams({
        [ApiListParam.Page]: String(page),
        [ApiListParam.PageSize]: String(API_MAX_PAGE_SIZE),
        [ApiListParam.Sort]: SORT_FIELDS.description.field,
        [ApiListParam.Order]: SortDirection.Asc,
      });
      if (scope.subCategoryCode) params.set(ApiListParam.SubCategoryCode, scope.subCategoryCode);
      else params.set(ApiListParam.CategoryCode, scope.categoryCode);
      return this.http.get<Page<Product>>(`${ApiRoute.Products}?${params.toString()}`);
    };
    const first = await pageOf(1);
    const rest = Array.from({ length: pageCount(first) - 1 }, (_, i) => pageOf(i + 2));
    const pages = await Promise.all(rest);
    return [first, ...pages].flatMap((p) => p.items);
  }

  async search(query: ProductQuery): Promise<Page<Product>> {
    const body = await this.http.get<Page<Product> | Product[]>(
      ApiRoute.Products + listQueryString(query, SORT_FIELDS),
    );
    return readPage(body, query, PRODUCT_TABLE_RULES);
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
