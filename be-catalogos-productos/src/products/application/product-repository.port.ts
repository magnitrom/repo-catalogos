import type { Page, PageRequest } from '../../common/domain/page';
import type { ProductSortField } from '../../common/enums';
import type { ProductRecord } from '../domain/product';
import type { ProductSearch } from '../domain/product-search';

/** Consulta del listado (diseño 010, 4.3). Los códigos llegan normalizados. */
export interface ProductListQuery {
  search: ProductSearch | null;
  categoryCode?: string;
  subCategoryCode?: string;
  page: PageRequest<ProductSortField>;
}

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
  /** Una página que cumple la búsqueda y los filtros, con el total sin paginar. */
  list(query: ProductListQuery): Promise<Page<ProductRecord>>;
  findById(id: number): Promise<ProductRecord | null>;
  existsByUpcCode(upcCode: string): Promise<boolean>;
  /** @throws DuplicateUpcCodeError si la base rechaza el UPC (dos altas que compiten). */
  create(product: NewProduct): Promise<ProductRecord>;
  /** @throws ProductNotFoundError si el producto ya no existe. */
  update(id: number, changes: ProductChanges): Promise<ProductRecord>;
  /** `false` si no existía. */
  delete(id: number): Promise<boolean>;
}
