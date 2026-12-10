/** Parámetros de la URL que leen las pantallas. */
export enum QueryParam {
  Search = 'q',
  /** Página de una tabla, desde 1. */
  Page = 'page',
  /** Filas por página. */
  PageSize = 'size',
  /** Columna por la que se ordena una tabla. */
  Sort = 'sort',
  /** Sentido del orden (`SortDirection`). */
  Order = 'order',
  /** Filtro por resultado en el resumen de una carga (`ImportRowFilter`). */
  Outcome = 'outcome',
  Category = 'category',
  Subcategory = 'subcategory',
  Next = 'next',
  Expired = 'expired',
}

/** Valor de `?expired=` cuando la sesión venció. */
export const EXPIRED_FLAG = '1';
