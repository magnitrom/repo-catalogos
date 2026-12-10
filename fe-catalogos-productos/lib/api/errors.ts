import type { ApiErrorBody } from '@/lib/contracts/types';

/**
 * Error de la API con el formato único del contrato. Las pantallas muestran `message` y el
 * `requestId` como código de seguimiento; `fieldError` ubica un 400 o 409 bajo su campo.
 */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly requestId: string;
  readonly details: { field: string; message: string }[];

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiRequestError';
    this.status = body.statusCode;
    this.requestId = body.requestId;
    this.details = body.details ?? [];
  }

  /** Mensaje de la API para un campo concreto, si lo trae. */
  fieldError(field: string): string | undefined {
    return this.details.find((d) => d.field === field)?.message;
  }
}

/** Mensaje y código de seguimiento de cualquier error, para mostrarlo tal cual. */
export function describeError(error: unknown): { message: string; requestId?: string } {
  if (error instanceof ApiRequestError) {
    return { message: error.message, requestId: error.requestId };
  }
  return { message: 'No se pudo conectar con la API. Revisa que esté en marcha.' };
}
