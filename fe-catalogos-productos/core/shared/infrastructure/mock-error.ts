import type { HttpStatus } from '@/common/enums';
import { ApiError } from '../domain/api-error';
import type { FieldError } from '../domain/api-error';

/** Error con el formato del contrato, para que los adaptadores de maquetación fallen como la API. */
export function mockApiError(
  status: HttpStatus,
  error: string,
  message: string,
  details?: FieldError[],
): ApiError {
  return new ApiError({
    statusCode: status,
    error,
    message,
    requestId: crypto.randomUUID(),
    details,
  });
}
