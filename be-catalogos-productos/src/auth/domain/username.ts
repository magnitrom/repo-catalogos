/** El usuario es un correo: se compara sin espacios al borde y en minúsculas. */
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}
