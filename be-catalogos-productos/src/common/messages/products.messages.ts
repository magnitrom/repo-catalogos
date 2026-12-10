import { DomainErrorCode } from '../enums/domain-error-code.enum';

/** Mensajes de productos y catálogo (diseño HU-02, 5.4). */
export const PRODUCT_ERROR_MESSAGES = {
  [DomainErrorCode.ProductNotFound]: 'El producto no existe',
  [DomainErrorCode.CategoryNotFound]: 'La categoría no existe',
  [DomainErrorCode.UnknownCategory]: 'La categoría indicada no existe',
  [DomainErrorCode.UnknownSubCategory]: 'La subcategoría indicada no existe',
  [DomainErrorCode.SubCategoryMismatch]: 'La subcategoría no pertenece a la categoría indicada',
  [DomainErrorCode.DuplicateUpcCode]: 'El código UPC ya existe',
  [DomainErrorCode.UpcCodeImmutable]:
    'El código UPC no se puede modificar; elimina el producto y créalo de nuevo',
} as const;
