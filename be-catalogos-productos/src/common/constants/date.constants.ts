/** Designador de UTC en ISO 8601: el formato de intercambio de la API termina en `Z`. */
export const UTC_DESIGNATOR = 'Z';

/** Milisegundos por unidad de las duraciones de configuración. */
export const DURATION_UNIT_MS: Readonly<Record<string, number>> = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};
