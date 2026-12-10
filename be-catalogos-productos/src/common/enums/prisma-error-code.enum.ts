/** Códigos de error de Prisma que los repositorios traducen a errores de negocio. */
export enum PrismaErrorCode {
  UniqueViolation = 'P2002',
  ForeignKeyViolation = 'P2003',
  RecordNotFound = 'P2025',
}
