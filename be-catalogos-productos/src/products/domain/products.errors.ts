import { DomainError } from '../../common/domain/domain-error';
import { DomainErrorCode, ProductField } from '../../common/enums';
import { PRODUCT_ERROR_MESSAGES } from '../../common/messages';

type ProductErrorCode = keyof typeof PRODUCT_ERROR_MESSAGES;

/** Error de productos o catálogo, con el texto centralizado de su código y el campo que lo causa. */
abstract class ProductError extends DomainError {
  abstract override readonly code: ProductErrorCode;
}

export function productError<C extends ProductErrorCode>(code: C, field?: ProductField) {
  return class extends ProductError {
    readonly code = code;
    constructor() {
      super(PRODUCT_ERROR_MESSAGES[code], field);
    }
  };
}

export class ProductNotFoundError extends productError(DomainErrorCode.ProductNotFound) {}
/** Categoría del cuerpo que no existe: 400, la ruta sí existe. */
export class UnknownCategoryError extends productError(
  DomainErrorCode.UnknownCategory,
  ProductField.CategoryCode,
) {}
export class UnknownSubCategoryError extends productError(
  DomainErrorCode.UnknownSubCategory,
  ProductField.SubCategoryCode,
) {}
export class SubCategoryMismatchError extends productError(
  DomainErrorCode.SubCategoryMismatch,
  ProductField.SubCategoryCode,
) {}
/** Solo puede ocurrir en el alta: el UPC no se edita (ADR-021). */
export class DuplicateUpcCodeError extends productError(
  DomainErrorCode.DuplicateUpcCode,
  ProductField.UpcCode,
) {}
export class UpcCodeImmutableError extends productError(
  DomainErrorCode.UpcCodeImmutable,
  ProductField.UpcCode,
) {}
