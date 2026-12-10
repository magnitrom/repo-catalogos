'use client';

import type { SubCategory } from '@/core/catalog/domain/catalog';
import { useServices } from '@/lib/services/ServicesProvider';
import { useAsync } from './useAsync';

/** Categorías; la caché vive en los casos de uso del catálogo. */
export function useCategories() {
  const { catalog } = useServices();
  return useAsync(() => catalog.listCategories(), [catalog]);
}

/** Subcategorías de una categoría (HU-E3). Sin categoría devuelve una lista vacía. */
export function useSubcategories(categoryCode: string | undefined) {
  const { catalog } = useServices();
  return useAsync(
    () =>
      categoryCode ? catalog.listSubcategories(categoryCode) : Promise.resolve<SubCategory[]>([]),
    [catalog, categoryCode],
  );
}
