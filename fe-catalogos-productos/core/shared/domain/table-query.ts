import { SortDirection } from '@/common/enums';

/** Orden de una tabla: una columna y su sentido. `null` es el orden que da la API. */
export interface SortState<K extends string> {
  key: K;
  direction: SortDirection;
}

/** Lo que pide una tabla: búsqueda, orden y página (empieza en 1). */
export interface TableQuery<K extends string> {
  search: string;
  sort: SortState<K> | null;
  page: number;
  pageSize: number;
}

/** Una página de resultados, con la misma forma que la respuesta paginada de la API. */
export interface Page<T> {
  items: T[];
  /** Filas que cumplen la búsqueda, en todas las páginas. */
  total: number;
  /** Página efectiva, desde 1: si la pedida no existe, la más cercana. */
  page: number;
  pageSize: number;
}

/** Páginas que hay en total; al menos una, aunque no haya filas. */
export function pageCount(page: Pick<Page<unknown>, 'total' | 'pageSize'>): number {
  return Math.max(1, Math.ceil(page.total / page.pageSize));
}

/** Valor por el que se ordena una celda. `null` (sin dato) va siempre al final. */
export type SortValue = string | number | null;

export interface TableRules<T, K extends string> {
  matches: (item: T, search: string) => boolean;
  sortValue: (item: T, key: K) => SortValue;
}

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/** Compara dos valores: texto sin distinguir mayúsculas ni tildes, números como números. */
export function compareValues(a: SortValue, b: SortValue): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}

/** Orden estable: a igual valor se respeta el orden de llegada. Los vacíos quedan al final. */
export function sortItems<T, K extends string>(
  items: readonly T[],
  sort: SortState<K> | null,
  sortValue: (item: T, key: K) => SortValue,
): T[] {
  if (!sort) return [...items];
  const sign = sort.direction === SortDirection.Asc ? 1 : -1;
  return items
    .map((item, index) => ({ item, index, value: sortValue(item, sort.key) }))
    .sort((x, y) => {
      if (x.value === null || y.value === null) return compareValues(x.value, y.value);
      return sign * compareValues(x.value, y.value) || x.index - y.index;
    })
    .map(({ item }) => item);
}

/** Corta una página. Una página fuera de rango se ajusta a la última (o a la primera). */
export function paginate<T>(items: readonly T[], page: number, pageSize: number): Page<T> {
  const last = pageCount({ total: items.length, pageSize });
  const current = Math.min(Math.max(1, page), last);
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page: current,
    pageSize,
  };
}

/**
 * Búsqueda, orden y página sobre una lista completa, en memoria. La usan el adaptador de
 * maquetación y el adaptador HTTP mientras la API devuelva la lista entera; con la respuesta
 * paginada de la API, el trabajo lo hace el servidor.
 */
export function queryTable<T, K extends string>(
  items: readonly T[],
  query: TableQuery<K>,
  rules: TableRules<T, K>,
): Page<T> {
  const found = query.search ? items.filter((item) => rules.matches(item, query.search)) : items;
  return paginate(sortItems(found, query.sort, rules.sortValue), query.page, query.pageSize);
}

/**
 * Números de página a mostrar: siempre la primera y la última, y las vecinas de la actual.
 * `null` marca un salto.
 */
export function pageWindow(page: number, pageCount: number, neighbours = 1): (number | null)[] {
  const pages: (number | null)[] = [];
  for (let n = 1; n <= pageCount; n++) {
    const near = Math.abs(n - page) <= neighbours;
    if (n === 1 || n === pageCount || near) pages.push(n);
    else if (pages.at(-1) !== null) pages.push(null);
  }
  return pages;
}
