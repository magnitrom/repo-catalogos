import type { SortOrder } from '../enums/list-query.enum';

/** Una página de un listado: las filas pedidas y el total sin paginar. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Qué página pedir y en qué orden. `F` son las columnas ordenables del recurso. */
export interface PageRequest<F extends string> {
  page: number;
  pageSize: number;
  sort: F;
  order: SortOrder;
}

/** Filas que se saltan para llegar a la página pedida (paginado por offset). */
export function offsetOf(request: Pick<PageRequest<string>, 'page' | 'pageSize'>): number {
  return (request.page - 1) * request.pageSize;
}
