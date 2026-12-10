/** Tokens de inyección de los puertos de la arquitectura hexagonal. */
export const InjectionToken = {
  Clock: Symbol('Clock'),
  CatalogSource: Symbol('CatalogSource'),
  LoadRepository: Symbol('LoadRepository'),
  LoadReport: Symbol('LoadReport'),
  PasswordHasher: Symbol('PasswordHasher'),
} as const;
