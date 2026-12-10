/** Límites del contrato. La API los valida igual; aquí sirven para avisar antes de enviar. */
export const Limits = {
  /** Largo de `upcDescription` en la base. */
  DescriptionMax: 200,
  /** UPC-A: exactamente 12 dígitos. */
  UpcLength: 12,
  /** Largo de `users.username` en la base. */
  UsernameMax: 150,
  /** Largo de `roles.name` en la base. */
  RoleNameMax: 100,
  /** Política de contraseñas nuevas (diseño HU-03, 5.6). */
  PasswordMin: 8,
  /** Límite de bcrypt, en bytes UTF-8. */
  PasswordMaxBytes: 72,
} as const;

/**
 * Expresiones regulares de validación y formato. Las de validación no llevan la bandera `g` (no
 * guardan estado); `Whitespace` y `Diacritics` la llevan porque solo se usan con `replace`.
 */
export const Patterns = {
  UpcCode: /^\d{12}$/,
  Digits: /^\d+$/,
  Whitespace: /\s+/g,
  Diacritics: /\p{Diacritic}/gu,
  /** Milisegundos de `toISOString()`, que el formato de la API no lleva. */
  IsoMilliseconds: /\.\d{3}Z$/,
  /** Código de rol propio: minúscula inicial, luego minúsculas, dígitos o guiones; 2 a 30. */
  RoleCode: /^[a-z][a-z0-9-]{1,29}$/,
  /** Al menos una letra y un dígito en una contraseña nueva (cualquier alfabeto). */
  PasswordLetter: /\p{L}/u,
  PasswordDigit: /\p{Nd}/u,
} as const;

/** Agrupación del UPC-A como se imprime bajo el código de barras: 1-5-5-1. */
export const UPC_GROUPS = [1, 5, 5, 1] as const;
