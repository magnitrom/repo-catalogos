/** Tokens de inyección de los puertos de la arquitectura hexagonal. */
export const InjectionToken = {
  Clock: Symbol('Clock'),
  CatalogSource: Symbol('CatalogSource'),
  LoadRepository: Symbol('LoadRepository'),
  LoadReport: Symbol('LoadReport'),
  PasswordHasher: Symbol('PasswordHasher'),
  RandomSource: Symbol('RandomSource'),
  UserRepository: Symbol('UserRepository'),
  SessionRepository: Symbol('SessionRepository'),
  TokenService: Symbol('TokenService'),
  SessionTtlMs: Symbol('SessionTtlMs'),
  RoleRepository: Symbol('RoleRepository'),
  UserAdminRepository: Symbol('UserAdminRepository'),
  ProductRepository: Symbol('ProductRepository'),
  SubCategoryLookup: Symbol('SubCategoryLookup'),
  ImportRegistry: Symbol('ImportRegistry'),
} as const;
