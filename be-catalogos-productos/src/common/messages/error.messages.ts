/** Textos de los errores de negocio y de arranque. */
export const ERROR_MESSAGES = {
  invalidUpcCode: (raw: string, length: number) =>
    `El código UPC "${raw}" no es válido: debe tener exactamente ${length} dígitos`,
  invalidCsvHeader: (expected: string, found: string) =>
    `Cabecera del CSV inválida. Se esperaba "${expected}" y se encontró "${found}". No se cargó nada.`,
  invalidConfiguration: (detail: string) =>
    `Configuración inválida. Revisa .env (ver .env.example). ${detail}`,
  invalidDuration: (value: string) =>
    `Duración inválida "${value}": usa un número seguido de s, m, h o d (por ejemplo 15m)`,
  unexpected: 'Ocurrió un error inesperado',
  validationFailed: 'La solicitud tiene datos inválidos',
  fieldNotAllowed: 'no es un campo permitido',
} as const;
