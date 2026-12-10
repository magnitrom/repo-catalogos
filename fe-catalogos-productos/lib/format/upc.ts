/** Un UPC-A válido para mostrar: exactamente 12 dígitos. */
export const UPC_PATTERN = /^\d{12}$/;

/**
 * Agrupa un UPC-A como se imprime bajo el código de barras: 1-5-5-1 (`0 10433 21819 4`).
 * Si no tiene 12 dígitos, lo devuelve tal cual.
 */
export function groupUpc(upc: string): string {
  if (!UPC_PATTERN.test(upc)) return upc;
  return `${upc[0]} ${upc.slice(1, 6)} ${upc.slice(6, 11)} ${upc[11]}`;
}
