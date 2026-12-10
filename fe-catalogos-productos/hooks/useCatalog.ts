'use client';

import * as api from '@/lib/api/client';
import type { Category, SubCategory } from '@/lib/contracts/types';
import { useAsync } from './useAsync';

// Caché en memoria durante la sesión (gobernanza 6): categorías una vez, subcategorías por código.
let categoriesCache: Promise<Category[]> | undefined;
const subcategoriesCache = new Map<string, Promise<SubCategory[]>>();

function cached<T>(promise: Promise<T>, onFail: () => void): Promise<T> {
  promise.catch(onFail);
  return promise;
}

export function useCategories() {
  return useAsync(() => {
    categoriesCache ??= cached(api.getCategories(), () => (categoriesCache = undefined));
    return categoriesCache;
  }, []);
}

/** Subcategorías de una categoría (HU-E3). Sin categoría devuelve una lista vacía. */
export function useSubcategories(categoryCode: string | undefined) {
  return useAsync(() => {
    if (!categoryCode) return Promise.resolve<SubCategory[]>([]);
    let entry = subcategoriesCache.get(categoryCode);
    if (!entry) {
      entry = cached(api.getSubcategories(categoryCode), () =>
        subcategoriesCache.delete(categoryCode),
      );
      subcategoriesCache.set(categoryCode, entry);
    }
    return entry;
  }, [categoryCode]);
}
