import { ApiListParam } from '@/common/constants';
import { SortDirection } from '@/common/enums';
import { queryTable } from '../domain/table-query';
import type { Page, TableQuery, TableRules } from '../domain/table-query';

/**
 * Campo de la API por el que ordena cada columna del Front. La API habla con los nombres del
 * contrato, no con los de la interfaz. `reverse` invierte el sentido cuando el orden natural del
 * campo es el contrario al de la pantalla (por ejemplo, `active`: la pantalla pone primero las
 * cuentas activas en ascendente).
 */
export type ApiSortFields<K extends string> = Record<K, { field: string; reverse?: boolean }>;

const flip = (direction: SortDirection) =>
  direction === SortDirection.Asc ? SortDirection.Desc : SortDirection.Asc;

/** `?q=…&page=…&pageSize=…&sort=…&order=…` de un listado; sin búsqueda ni orden, se omiten. */
export function listQueryString<K extends string>(
  query: TableQuery<K>,
  sortFields: ApiSortFields<K>,
): string {
  const params = new URLSearchParams();
  if (query.search) params.set(ApiListParam.Search, query.search);
  params.set(ApiListParam.Page, String(query.page));
  params.set(ApiListParam.PageSize, String(query.pageSize));
  if (query.sort) {
    const { field, reverse } = sortFields[query.sort.key];
    params.set(ApiListParam.Sort, field);
    params.set(ApiListParam.Order, reverse ? flip(query.sort.direction) : query.sort.direction);
  }
  return `?${params.toString()}`;
}

/**
 * Lee la respuesta de un listado. La API paginada responde `{ items, total, page, pageSize }`; la
 * versión actual del contrato, la lista entera. Mientras convivan, una lista se busca, ordena y
 * pagina aquí con las mismas reglas, y la pantalla recibe siempre una `Page`. Cuando la API publique
 * el cambio, este respaldo se borra.
 */
export function readPage<T, K extends string>(
  body: Page<T> | T[],
  query: TableQuery<K>,
  rules: TableRules<T, K>,
): Page<T> {
  return Array.isArray(body) ? queryTable(body, query, rules) : body;
}
