import { DomainErrorCode } from '../common/enums';
import { productError } from '../products/domain/products.errors';

/** Categoría de la ruta que no existe: 404 (la del cuerpo de un producto es 400, `UNKNOWN_CATEGORY`). */
export class CategoryNotFoundError extends productError(DomainErrorCode.CategoryNotFound) {}
