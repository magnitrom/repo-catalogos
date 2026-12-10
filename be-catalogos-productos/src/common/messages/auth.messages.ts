import { DomainErrorCode } from '../enums/domain-error-code.enum';

/** Mensajes de los errores de autenticación (diseño HU-03, 5.9; contrato, sección 4). */
export const AUTH_ERROR_MESSAGES = {
  [DomainErrorCode.InvalidCredentials]: 'Usuario o contraseña incorrectos',
  [DomainErrorCode.SessionRequired]: 'Inicia sesión para continuar',
  [DomainErrorCode.SessionExpired]: 'La sesión expiró. Inicia sesión de nuevo',
  [DomainErrorCode.PermissionDenied]: 'No tienes permiso para esta acción',
  [DomainErrorCode.PasswordChangeRequired]:
    'Debes cambiar tu contraseña temporal antes de continuar',
  [DomainErrorCode.UserNotFound]: 'El usuario no existe',
  [DomainErrorCode.InvalidCurrentPassword]: 'La contraseña actual no es correcta',
  [DomainErrorCode.WeakPassword]:
    'La nueva contraseña no cumple la política: de 8 a 72 caracteres, con al menos una letra y un dígito',
  [DomainErrorCode.PasswordReused]: 'La nueva contraseña debe ser distinta de la actual',
  [DomainErrorCode.SelfResetNotAllowed]:
    'Para cambiar tu propia contraseña usa /auth/change-password',
} as const;

/** Textos del comando `npm run user:reset-password`. */
export const RESET_PASSWORD_CLI_MESSAGES = {
  usage: 'Uso: npm run user:reset-password -- <usuario>',
  done: (username: string, temporaryPassword: string) =>
    `Contraseña temporal de ${username}: ${temporaryPassword}\nSe muestra una sola vez. Deberá cambiarla al iniciar sesión.\n`,
  failed: 'No se pudo restablecer la contraseña.',
} as const;
