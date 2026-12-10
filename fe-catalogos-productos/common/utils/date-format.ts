import { Patterns } from '../constants';

const pad = (n: number) => String(n).padStart(2, '0');

/** Solo la fecha `dd/mm/yyyy`, siempre en UTC (gobernanza 4.4). */
export function formatUtcDate(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** Fecha y hora `dd/mm/yyyy HH:mm`, siempre en UTC. */
export function formatUtc(iso: string): string {
  const d = new Date(iso);
  return `${formatUtcDate(iso)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** Instante actual en el formato de intercambio de la API: `YYYY-MM-DDTHH:mm:ssZ`. */
export function nowIsoUtc(): string {
  return new Date().toISOString().replace(Patterns.IsoMilliseconds, 'Z');
}
