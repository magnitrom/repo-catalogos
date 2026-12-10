/** Nombres de las variables de entorno (ver `.env.example` y gobernanza 4.6). */
export enum EnvKey {
  DatabaseUrl = 'DATABASE_URL',
  Port = 'PORT',
  JwtSecret = 'JWT_SECRET',
  JwtExpiresIn = 'JWT_EXPIRES_IN',
  RefreshExpiresIn = 'REFRESH_EXPIRES_IN',
  CookieSecure = 'COOKIE_SECURE',
  CorsOrigin = 'CORS_ORIGIN',
  ExposeErrorDetails = 'EXPOSE_ERROR_DETAILS',
  CsvPath = 'CSV_PATH',
  LogLevel = 'LOG_LEVEL',
}
