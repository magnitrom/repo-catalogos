/** `GET /categories`. */
export interface Category {
  code: string;
  name: string;
}

/** `GET /categories/:categoryCode/subcategories`. */
export interface SubCategory {
  code: string;
  name: string;
  categoryCode: string;
}
