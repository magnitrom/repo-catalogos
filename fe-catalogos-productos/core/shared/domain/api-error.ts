import { HttpStatus } from '@/common/enums';

export interface FieldError {
  field: string;
  message: string;
}

/** Formato único de error de la API (contrato, sección 4). */
export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  requestId: string;
  details?: FieldError[];
}

/**
 * Error de la API. Las pantallas muestran `message` y el `requestId` como código de seguimiento;
 * `fieldError` ubica un 400 o 409 bajo su campo.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly requestId: string;
  readonly details: FieldError[];

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = body.statusCode;
    this.requestId = body.requestId;
    this.details = body.details ?? [];
  }

  is(status: HttpStatus): boolean {
    return this.status === status;
  }

  /** Mensaje de la API para un campo concreto, si lo trae. */
  fieldError(field: string): string | undefined {
    return this.details.find((d) => d.field === field)?.message;
  }
}

/** La API no respondió (apagada, sin red o CORS). */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('NetworkError', { cause });
    this.name = 'NetworkError';
  }
}

export function isApiError(error: unknown, status?: HttpStatus): error is ApiError {
  return error instanceof ApiError && (status === undefined || error.is(status));
}
