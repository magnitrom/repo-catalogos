/** Parámetros de autenticación y sesiones (ADR-019, ADR-020). */
export const AuthSettings = {
  AccessCookiePath: '/',
  RefreshCookiePath: '/auth/refresh',
  /** Bytes aleatorios del refresh token antes de codificarlo en base64url. */
  RefreshTokenBytes: 64,
  /** Intentos de login y refresh por IP en la ventana (5.7 del diseño). */
  LoginThrottle: { limit: 5, ttlMs: 60_000 },
  /**
   * Tras rotar un refresh, el viejo reusado dentro de esta ventana se toma como otra pestaña que
   * pidió lo mismo a la vez: 401 sin cerrar la sesión. Pasada la ventana, el reuso la cierra.
   */
  RefreshReuseGraceMs: 10_000,
} as const;

export const PasswordPolicy = {
  MinLength: 8,
  /** Límite de bcrypt en bytes UTF-8: lo que pase de aquí se ignoraría al comparar. */
  MaxBytes: 72,
} as const;

export const TemporaryPasswordFormat = {
  /** Sin caracteres que se confunden al dictarla: 0/O, 1/l/I. */
  Alphabet: 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789',
  Groups: 4,
  GroupSize: 4,
  Separator: '-',
} as const;

/**
 * Hash bcrypt (costo 12) de un texto aleatorio descartado. El login lo compara cuando el usuario no
 * existe, para tardar lo mismo que con una contraseña mala y no revelar qué usuarios existen.
 */
export const DUMMY_PASSWORD_HASH = '$2b$12$mxnWszFn6H5zwORvBvLonuYBDZFliH3xFfnqbqnCTAfs.AOT0BopG';

/** Esquema del header `Authorization` para clientes sin cookies (ADR-005). */
export const BEARER_PREFIX = 'Bearer ';

/** Algoritmo de firma del access token (enunciado: JWT HS256). */
export const JWT_ALGORITHM = 'HS256';

/** Algoritmo del hash con que se guarda el refresh token. */
export const REFRESH_TOKEN_HASH_ALGORITHM = 'sha256';
