import { UiTiming } from '@/common/constants';
import { HttpStatus, SortDirection } from '@/common/enums';
import { translate } from '@/common/i18n/translator';
import { delay, nowIsoUtc } from '@/common/utils';
import { queryTable } from '@/core/shared/domain/table-query';
import type { Page } from '@/core/shared/domain/table-query';
import { mockApiError } from '@/core/shared/infrastructure/mock-error';
import type { ProductsGateway } from '../../application/products.gateway';
import { PRODUCT_TABLE_RULES, inScope } from '../../domain/product';
import type { Product, ProductInput, ProductQuery, ProductScope } from '../../domain/product';
import { PRODUCTS_SEED } from './products.seed';

/** Todo el alcance en una página, por descripción, como lo pide el adaptador HTTP. */
const BY_DESCRIPTION: ProductQuery = {
  search: '',
  sort: { key: 'description', direction: SortDirection.Asc },
  page: 1,
  pageSize: Number.MAX_SAFE_INTEGER,
};

/**
 * Productos de maquetación (D-10) mientras la API no publique `/products`. Guarda los cambios en
 * memoria durante la visita y falla con los mismos 400, 404 y 409 del contrato. La autorización
 * la sigue decidiendo la API real: este adaptador solo se usa con una sesión válida.
 */
export class MockProductsGateway implements ProductsGateway {
  private products: Product[] = PRODUCTS_SEED.map((p) => ({ ...p }));

  async listIn(scope: ProductScope): Promise<Product[]> {
    await delay(UiTiming.MockLatencyMs);
    const { items } = queryTable(
      this.products.filter((p) => inScope(p, scope)),
      BY_DESCRIPTION,
      PRODUCT_TABLE_RULES,
    );
    return items.map((p) => ({ ...p }));
  }

  /** Responde como la API paginada: `{ items, total, page, pageSize }`. */
  async search(query: ProductQuery): Promise<Page<Product>> {
    await delay(UiTiming.MockLatencyMs);
    const page = queryTable(this.products, query, PRODUCT_TABLE_RULES);
    return { ...page, items: page.items.map((p) => ({ ...p })) };
  }

  async get(id: number): Promise<Product> {
    await delay(UiTiming.MockLatencyMs);
    return { ...this.find(id) };
  }

  async create(input: ProductInput): Promise<Product> {
    await delay(UiTiming.MockLatencyMs);
    this.check(input);
    const now = nowIsoUtc();
    const actor = translate('mockApi.actor');
    const product: Product = {
      id: Math.max(0, ...this.products.map((p) => p.id)) + 1,
      upcDescription: input.upcDescription ?? null,
      upcCode: input.upcCode,
      categoryCode: input.categoryCode,
      subCategoryCode: input.subCategoryCode,
      dateAdded: now,
      updatedDate: now,
      addedBy: actor,
      modifiedBy: actor,
    };
    this.products = [...this.products, product];
    return { ...product };
  }

  async update(id: number, input: ProductInput): Promise<Product> {
    await delay(UiTiming.MockLatencyMs);
    const current = this.find(id);
    this.check(input, id);
    const updated: Product = {
      ...current,
      upcDescription: input.upcDescription ?? null,
      upcCode: input.upcCode,
      categoryCode: input.categoryCode,
      subCategoryCode: input.subCategoryCode,
      updatedDate: nowIsoUtc(),
      modifiedBy: translate('mockApi.actor'),
    };
    this.products = this.products.map((p) => (p.id === id ? updated : p));
    return { ...updated };
  }

  async remove(id: number): Promise<void> {
    await delay(UiTiming.MockLatencyMs);
    this.find(id);
    this.products = this.products.filter((p) => p.id !== id);
  }

  private find(id: number): Product {
    const product = this.products.find((p) => p.id === id);
    if (!product) {
      throw mockApiError(
        HttpStatus.NotFound,
        translate('mockApi.notFound'),
        translate('mockApi.productNotFound', { id }),
      );
    }
    return product;
  }

  private check(input: ProductInput, ignoreId?: number): void {
    if (!input.subCategoryCode.startsWith(`${input.categoryCode}-`)) {
      throw mockApiError(
        HttpStatus.BadRequest,
        translate('mockApi.badRequest'),
        translate('mockApi.subcategoryMismatch'),
        [{ field: 'subCategoryCode', message: translate('mockApi.subcategoryMismatchField') }],
      );
    }
    if (this.products.some((p) => p.upcCode === input.upcCode && p.id !== ignoreId)) {
      throw mockApiError(
        HttpStatus.Conflict,
        translate('mockApi.conflict'),
        translate('mockApi.upcTaken'),
        [{ field: 'upcCode', message: translate('mockApi.upcTakenField') }],
      );
    }
  }
}
