/** Fuente de la hora actual. Inyectable para que las reglas con fechas se prueben sin el reloj real. */
export interface Clock {
  now(): Date;
}

export const CLOCK = Symbol('CLOCK');
