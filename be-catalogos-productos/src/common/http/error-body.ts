/** Un campo inválido de la solicitud. */
export interface FieldError {
  field: string;
  message: string;
}

/** Formato único de error de la API (contrato, sección 4). */
export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
  requestId: string;
  details?: FieldError[];
  /** Solo con `EXPOSE_ERROR_DETAILS=true` (ADR-008). */
  detail?: string;
  stack?: string;
}
