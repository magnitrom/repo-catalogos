/** Expresiones regulares de validación y formato. Ninguna lleva la bandera `g`: no guardan estado. */
export const Patterns = {
  /** UPC: exactamente 12 dígitos, conservando ceros iniciales (ADR-013). */
  UpcCode: /^\d{12}$/,
  CategoryCode: /^[A-Z0-9]+$/,
  /** `CATEGORIA-SUB`: el prefijo es el código de la categoría. */
  SubCategoryCode: /^[A-Z0-9]+-[A-Z0-9]+$/,
  /** `YYYY-MM-DDTHH:mm:ssZ`, el formato de intercambio de la API. */
  IsoUtcDateTime: /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/,
  /** `dd/mm/yyyy HH:mm[:ss]`, formato alternativo que aparece en el CSV. */
  DayFirstDateTime: /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})(?::(\d{2}))?$/,
  IsoMilliseconds: /\.\d{3}Z$/,
  NumericId: /^\d+$/,
  /** Uno o más espacios seguidos (para `split`). */
  Whitespace: /\s+/,
  /** Al menos una letra y un dígito en una contraseña nueva (cualquier alfabeto). */
  PasswordLetter: /\p{L}/u,
  PasswordDigit: /\p{Nd}/u,
  /** Duración de las variables de entorno: `30s`, `15m`, `8h`, `7d`. */
  Duration: /^(\d+)([smhd])$/,
  /** UUID en minúsculas o mayúsculas, como el `x-request-id` que acepta la API. */
  /** Código de rol propio: minúscula inicial, luego minúsculas, dígitos o guiones; 2 a 30. */
  RoleCode: /^[a-z][a-z0-9-]{1,29}$/,
  Uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
} as const;
