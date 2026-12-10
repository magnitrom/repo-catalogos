/** Códigos estables de los errores de negocio; el filtro HTTP los traduce a un estado. */
export enum DomainErrorCode {
  InvalidUpcCode = 'INVALID_UPC_CODE',
  InvalidCsvHeader = 'INVALID_CSV_HEADER',
  InvalidCredentials = 'INVALID_CREDENTIALS',
  SessionRequired = 'SESSION_REQUIRED',
  SessionExpired = 'SESSION_EXPIRED',
  PermissionDenied = 'PERMISSION_DENIED',
  PasswordChangeRequired = 'PASSWORD_CHANGE_REQUIRED',
  UserNotFound = 'USER_NOT_FOUND',
  InvalidCurrentPassword = 'INVALID_CURRENT_PASSWORD',
  WeakPassword = 'WEAK_PASSWORD',
  PasswordReused = 'PASSWORD_REUSED',
  SelfResetNotAllowed = 'SELF_RESET_NOT_ALLOWED',
}
