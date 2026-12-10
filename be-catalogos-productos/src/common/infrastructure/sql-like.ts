import { Prisma } from '../../generated/prisma/client';

/**
 * Versión SQL de `escapeLike` para una expresión ya normalizada en la base. Hace falta cuando la
 * normalización (`unaccent`) puede producir `%`, `_` o `\`: `％` pasa a `%` después de un escape en JS.
 */
export function escapeLikeSql(expression: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`replace(replace(replace(${expression}, '\\', '\\\\'), '%', '\\%'), '_', '\\_')`;
}

/** Caracteres con significado en un patrón `LIKE ... ESCAPE '\'`. */
const LIKE_SPECIAL = /[\\%_]/g;

/** Vuelve literal un texto para buscarlo con `LIKE`: `%`, `_` y `\` dejan de ser comodines. */
export function escapeLike(text: string): string {
  return text.replace(LIKE_SPECIAL, (char) => `\\${char}`);
}
