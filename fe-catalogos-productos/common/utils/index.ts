export { cx } from './class-names';
export { formatUtc, formatUtcDate, nowIsoUtc } from './date-format';
export { createSignal } from './signal';
export type { Signal } from './signal';
export { normalizeText, stripWhitespace } from './text';
export { groupUpc, isUpc } from './upc-format';

/** Espera `ms` milisegundos. */
export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
