import type { DomainErrorCode } from '../enums/domain-error-code.enum';

/**
 * Error de negocio. Cada subclase tiene un código estable que el filtro HTTP traduce a un estado,
 * sin que el dominio conozca HTTP. Si el error se debe a un dato de la petición, `field` lo nombra y
 * la respuesta lo incluye en `details`.
 */
export abstract class DomainError extends Error {
  abstract readonly code: DomainErrorCode;

  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
