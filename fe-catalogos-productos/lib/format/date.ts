const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Fecha ISO UTC en formato legible `dd/mm/yyyy HH:mm`, siempre en UTC (gobernanza 4.4).
 */
export function formatUtc(iso: string): string {
  const d = new Date(iso);
  return `${formatUtcDate(iso)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** Solo la fecha `dd/mm/yyyy` en UTC. */
export function formatUtcDate(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}
