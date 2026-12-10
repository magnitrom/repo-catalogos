'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS, UiTiming } from '@/common/constants';
import { QueryParam, SortDirection } from '@/common/enums';
import type { SortState, TableQuery } from '@/core/shared/domain/table-query';

type ParamChanges = Partial<Record<QueryParam, string | null>>;

const isPageSize = (value: number) => (PAGE_SIZE_OPTIONS as readonly number[]).includes(value);

/**
 * Búsqueda, orden y página de una tabla, guardados en la URL (`?q=&sort=&order=&page=&size=`):
 * se pueden compartir, sobreviven a recargar y el botón Atrás los recorre. Los valores por defecto
 * no se escriben, para que la URL quede limpia.
 */
export function useTableQuery<K extends string>(sortKeys: readonly K[]) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const query = useMemo<TableQuery<K>>(() => {
    const page = Number(params.get(QueryParam.Page));
    const pageSize = Number(params.get(QueryParam.PageSize));
    const key = params.get(QueryParam.Sort) as K | null;
    const direction =
      params.get(QueryParam.Order) === SortDirection.Desc ? SortDirection.Desc : SortDirection.Asc;
    return {
      search: params.get(QueryParam.Search) ?? '',
      sort: key && sortKeys.includes(key) ? { key, direction } : null,
      page: Number.isInteger(page) && page > 0 ? page : 1,
      pageSize: isPageSize(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
    };
  }, [params, sortKeys]);

  const update = useCallback(
    (changes: ParamChanges) => {
      const next = new URLSearchParams(params.toString());
      for (const [name, value] of Object.entries(changes)) {
        if (value) next.set(name, value);
        else next.delete(name);
      }
      const search = next.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const setSort = useCallback(
    (sort: SortState<K> | null) =>
      update({
        [QueryParam.Sort]: sort?.key ?? null,
        [QueryParam.Order]: sort?.direction === SortDirection.Desc ? SortDirection.Desc : null,
        [QueryParam.Page]: null,
      }),
    [update],
  );

  return {
    query,
    /** Una búsqueda nueva vuelve a la primera página. */
    setSearch: useCallback(
      (search: string) => update({ [QueryParam.Search]: search || null, [QueryParam.Page]: null }),
      [update],
    ),
    setPage: useCallback(
      (page: number) => update({ [QueryParam.Page]: page > 1 ? String(page) : null }),
      [update],
    ),
    setPageSize: useCallback(
      (size: number) =>
        update({
          [QueryParam.PageSize]: size === DEFAULT_PAGE_SIZE ? null : String(size),
          [QueryParam.Page]: null,
        }),
      [update],
    ),
    setSort,
    /** Un filtro propio de la pantalla en otro parámetro de la URL; vuelve a la primera página. */
    setFilter: useCallback(
      (name: QueryParam, value: string | null) =>
        update({ [name]: value, [QueryParam.Page]: null }),
      [update],
    ),
    /** Clic en una columna: ascendente, descendente y vuelta al orden de la API. */
    toggleSort: useCallback(
      (key: K) => {
        const current = query.sort?.key === key ? query.sort.direction : null;
        if (current === null) setSort({ key, direction: SortDirection.Asc });
        else if (current === SortDirection.Asc) setSort({ key, direction: SortDirection.Desc });
        else setSort(null);
      },
      [query.sort, setSort],
    ),
  };
}

/**
 * La consulta que de verdad se pide. Un cambio en la búsqueda espera `SearchDebounceMs` (cada tecla
 * no es una petición, venga del buscador de la tabla o del encabezado); página, orden y tamaño
 * salen enseguida. La búsqueda viaja sin espacios en los extremos.
 */
export function useSettledQuery<Q extends TableQuery<string>>(query: Q): Q {
  const wanted = useMemo(() => ({ ...query, search: query.search.trim() }), [query]);
  const [settled, setSettled] = useState(wanted);
  const wantedKey = JSON.stringify(wanted);
  const settledKey = JSON.stringify(settled);

  useEffect(() => {
    if (wantedKey === settledKey) return;
    const searchChanged = wanted.search !== settled.search;
    const timer = setTimeout(
      () => setSettled(wanted),
      searchChanged ? UiTiming.SearchDebounceMs : 0,
    );
    return () => clearTimeout(timer);
  }, [wanted, settled, wantedKey, settledKey]);

  return settled;
}
