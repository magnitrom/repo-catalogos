import type { PrismaErrorCode } from '../enums';
import { Prisma } from '../../generated/prisma/client';

/** `true` si Prisma rechazó la operación con ese código (unicidad, clave foránea, inexistente). */
export function isPrismaError(error: unknown, code: PrismaErrorCode): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code as PrismaErrorCode) === code
  );
}
