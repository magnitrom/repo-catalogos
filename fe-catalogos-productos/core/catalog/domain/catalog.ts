/** `GET /categories`. */
export interface Category {
  code: string;
  name: string;
  /** Productos de la categoría (todas sus subcategorías), sin filtros. 0 si no tiene. */
  productCount: number;
}

/** `GET /categories/:categoryCode/subcategories`. */
export interface SubCategory {
  code: string;
  name: string;
  categoryCode: string;
  /** Productos de la subcategoría, sin filtros. 0 si no tiene. */
  productCount: number;
}
