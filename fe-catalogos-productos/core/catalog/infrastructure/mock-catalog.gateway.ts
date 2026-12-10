import { UiTiming } from '@/common/constants';
import { HttpStatus } from '@/common/enums';
import { translate } from '@/common/i18n/translator';
import { delay } from '@/common/utils';
import { mockApiError } from '@/core/shared/infrastructure/mock-error';
import { PRODUCTS_SEED } from '@/core/products/infrastructure/mock/products.seed';
import type { CatalogGateway } from '../application/catalog.gateway';
import type { Category, SubCategory } from '../domain/catalog';

const uniqueSorted = (values: string[]) => [...new Set(values)].sort();

/**
 * Catálogo de maquetación (D-10), derivado de la semilla de productos, mientras la API no publique
 * `/categories`. Mismas firmas y mismo 404 que el contrato.
 */
export class MockCatalogGateway implements CatalogGateway {
  async listCategories(): Promise<Category[]> {
    await delay(UiTiming.MockLatencyMs);
    return uniqueSorted(PRODUCTS_SEED.map((p) => p.categoryCode)).map((code) => ({
      code,
      name: code,
    }));
  }

  async listSubcategories(categoryCode: string): Promise<SubCategory[]> {
    await delay(UiTiming.MockLatencyMs);
    const codes = uniqueSorted(
      PRODUCTS_SEED.filter((p) => p.categoryCode === categoryCode).map((p) => p.subCategoryCode),
    );
    if (codes.length === 0) {
      throw mockApiError(
        HttpStatus.NotFound,
        translate('mockApi.notFound'),
        translate('mockApi.categoryNotFound', { code: categoryCode }),
      );
    }
    return codes.map((code) => ({ code, name: code, categoryCode }));
  }
}
