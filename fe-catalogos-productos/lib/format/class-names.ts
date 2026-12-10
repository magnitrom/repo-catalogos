/** Une clases de Tailwind ignorando las vacías o condicionales en falso. */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
