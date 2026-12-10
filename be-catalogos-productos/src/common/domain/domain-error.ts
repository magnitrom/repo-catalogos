/**
 * Error de negocio. Cada subclase tiene un código estable que el filtro HTTP traduce a un estado,
 * sin que el dominio conozca HTTP.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
