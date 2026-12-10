/** Parámetros de la URL que leen las pantallas. */
export enum QueryParam {
  Search = 'q',
  Category = 'category',
  Subcategory = 'subcategory',
  Next = 'next',
  Expired = 'expired',
}

/** Valor de `?expired=` cuando la sesión venció. */
export const EXPIRED_FLAG = '1';
