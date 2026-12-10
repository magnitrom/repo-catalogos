'use client';

import type { Product, ProductQuery, ProductScope } from '@/core/products/domain/product';
import { useServices } from '@/lib/services/ServicesProvider';
import { useAsync } from './useAsync';
import { useSettledQuery } from './useTableQuery';

/**
 * Productos de una categoría o subcategoría (catálogo). Sin alcance, lista vacía. Al cambiar de
 * alcance se sigue viendo la lista anterior hasta que llega la nueva; `stale` lo dice para atenuarla.
 */
export function useScopedProducts(scope: ProductScope | undefined) {
  const { products } = useServices();
  const category = scope?.categoryCode;
  const subcategory = scope?.subCategoryCode;
  const key = `${category ?? ''}/${subcategory ?? ''}`;
  const state = useAsync(
    async (): Promise<{ key: string; items: Product[] }> => ({
      key,
      items: category
        ? await products.listProductsIn({ categoryCode: category, subCategoryCode: subcategory })
        : [],
    }),
    [products, key],
  );
  return {
    ...state,
    data: state.data?.items,
    stale: state.data !== undefined && state.data.key !== key,
  };
}

/** Una página del listado con búsqueda y orden. Mientras llega la siguiente, se ve la anterior. */
export function useProductsPage(query: ProductQuery) {
  const { products } = useServices();
  const settled = useSettledQuery(query);
  const state = useAsync(() => products.searchProducts(settled), [products, settled]);
  /** `query` es la consulta ya enviada: con ella se escribe «N resultados para…». */
  return { ...state, query: settled };
}

export function useProduct(id: number) {
  const { products } = useServices();
  return useAsync(() => products.getProduct(id), [products, id]);
}
