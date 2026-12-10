import { Patterns } from '../constants';

/** Texto comparable: sin tildes, en minúsculas y sin espacios en los extremos. */
export function normalizeText(value: string): string {
  return value.normalize('NFD').replace(Patterns.Diacritics, '').toLowerCase().trim();
}

/** Quita todos los espacios, por ejemplo los del UPC agrupado 1-5-5-1. */
export function stripWhitespace(value: string): string {
  return value.replace(Patterns.Whitespace, '');
}
