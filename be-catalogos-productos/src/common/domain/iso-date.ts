import { UTC_DESIGNATOR } from '../constants/date.constants';
import { Patterns } from '../constants/patterns.constants';

/**
 * Construye una fecha UTC y devuelve `null` si algún componente no existe en el calendario
 * (por ejemplo, 30 de febrero), en lugar de dejar que `Date` lo desborde al mes siguiente.
 */
export function utcDate(
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
  s: number,
): Date | null {
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  const ok =
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === mo - 1 &&
    date.getUTCDate() === d &&
    date.getUTCHours() === h &&
    date.getUTCMinutes() === mi &&
    date.getUTCSeconds() === s;
  return ok ? date : null;
}

/** Interpreta `YYYY-MM-DDTHH:mm:ssZ`; `null` si el formato o la fecha no son válidos. */
export function parseIsoUtc(value: string): Date | null {
  const m = Patterns.IsoUtcDateTime.exec(value);
  if (!m) return null;
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return utcDate(y, mo, d, h, mi, s);
}

/** Formato de intercambio de la API: UTC ISO 8601 sin milisegundos. */
export function toIsoUtc(date: Date): string {
  return date.toISOString().replace(Patterns.IsoMilliseconds, UTC_DESIGNATOR);
}
