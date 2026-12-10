/** Caracteres con significado en un patrón `LIKE ... ESCAPE '\'`. */
const LIKE_SPECIAL = /[\\%_]/g;

/** Vuelve literal un texto para buscarlo con `LIKE`: `%`, `_` y `\` dejan de ser comodines. */
export function escapeLike(text: string): string {
  return text.replace(LIKE_SPECIAL, (char) => `\\${char}`);
}
