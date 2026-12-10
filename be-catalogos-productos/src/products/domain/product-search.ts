import { Patterns } from '../../common/constants';

/** Búsqueda del listado de productos (diseño 010, 4.3). */
export interface ProductSearch {
  /** Se busca en la descripción, sin mayúsculas ni tildes. */
  text: string;
  /** Si el texto sin espacios son solo dígitos, también se busca en el UPC. */
  upcDigits: string | null;
}

/** `null` si no hay nada que buscar (ausente, vacío o solo espacios). */
export function parseProductSearch(q?: string): ProductSearch | null {
  const text = q?.trim();
  if (!text) return null;
  const digits = text.split(Patterns.Whitespace).join('');
  return { text, upcDigits: Patterns.NumericId.test(digits) ? digits : null };
}
