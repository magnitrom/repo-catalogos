import { Patterns, UPC_GROUPS } from '../constants';

/** Un UPC-A completo: exactamente 12 dígitos. */
export function isUpc(value: string): boolean {
  return Patterns.UpcCode.test(value);
}

/**
 * Agrupa un UPC-A como se imprime bajo el código de barras: 1-5-5-1 (`0 10433 21819 4`). Si no
 * tiene 12 dígitos, lo devuelve tal cual.
 */
export function groupUpc(upc: string): string {
  if (!isUpc(upc)) return upc;
  const groups: string[] = [];
  let start = 0;
  for (const size of UPC_GROUPS) {
    groups.push(upc.slice(start, start + size));
    start += size;
  }
  return groups.join(' ');
}
