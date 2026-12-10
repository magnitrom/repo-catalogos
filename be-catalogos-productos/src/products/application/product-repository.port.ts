import type { ProductRecord } from '../domain/product';

/** Alta: el adaptador usa `dateAdded` y `addedBy` también para `updatedDate` y `modifiedBy`. */
export interface NewProduct {
  upcDescription: string | null;
  upcCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  addedBy: string;
}

/** Edición: solo los campos editables que cambian, más la auditoría de la edición. */
export interface ProductChanges {
  upcDescription?: string | null;
  subCategoryCode?: string;
  updatedDate: Date;
  modifiedBy: string;
}

export interface ProductRepository {
  /** Todos los productos, ordenados por `id`. */
  list(): Promise<ProductRecord[]>;
  findById(id: number): Promise<ProductRecord | null>;
  existsByUpcCode(upcCode: string): Promise<boolean>;
  /** @throws DuplicateUpcCodeError si la base rechaza el UPC (dos altas que compiten). */
  create(product: NewProduct): Promise<ProductRecord>;
  /** @throws ProductNotFoundError si el producto ya no existe. */
  update(id: number, changes: ProductChanges): Promise<ProductRecord>;
  /** `false` si no existía. */
  delete(id: number): Promise<boolean>;
}
