import { UiTiming } from '@/common/constants';
import { HttpStatus } from '@/common/enums';
import { translate } from '@/common/i18n/translator';
import { delay } from '@/common/utils';
import { mockApiError } from '@/core/shared/infrastructure/mock-error';
import { PRODUCTS_SEED } from '@/core/products/infrastructure/mock/products.seed';
import type { CatalogGateway } from '../application/catalog.gateway';
import type { Category, SubCategory } from '../domain/catalog';

/** Códigos distintos, ordenados, con cuántas veces aparece cada uno. */
function countSorted(values: string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b));
}

/**
 * Catálogo de maquetación (D-10), derivado de la semilla de productos, mientras la API no publique
 * `/categories` o se trabaje sin ella. Mismas firmas, mismo `productCount` y mismo 404 que el
 * contrato (5.2).
 */
export class MockCatalogGateway implements CatalogGateway {
  async listCategories(): Promise<Category[]> {
    await delay(UiTiming.MockLatencyMs);
    return countSorted(PRODUCTS_SEED.map((p) => p.categoryCode)).map(([code, productCount]) => ({
      code,
      name: code,
      productCount,
    }));
  }

  async listSubcategories(categoryCode: string): Promise<SubCategory[]> {
    await delay(UiTiming.MockLatencyMs);
    const codes = countSorted(
      PRODUCTS_SEED.filter((p) => p.categoryCode === categoryCode).map((p) => p.subCategoryCode),
    );
    if (codes.length === 0) {
      throw mockApiError(
        HttpStatus.NotFound,
        translate('mockApi.notFound'),
        translate('mockApi.categoryNotFound', { code: categoryCode }),
      );
    }
    return codes.map(([code, productCount]) => ({ code, name: code, categoryCode, productCount }));
  }
}
