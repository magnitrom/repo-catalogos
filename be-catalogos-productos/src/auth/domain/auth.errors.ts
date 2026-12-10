import { DomainError } from '../../common/domain/domain-error';
import { DomainErrorCode } from '../../common/enums';
import { AUTH_ERROR_MESSAGES } from '../../common/messages';

type AuthErrorCode = keyof typeof AUTH_ERROR_MESSAGES;

/** Error de autenticación con código estable y el texto centralizado de ese código. */
abstract class AuthError extends DomainError {
  abstract override readonly code: AuthErrorCode;
}

function authError<C extends AuthErrorCode>(code: C) {
  return class extends AuthError {
    readonly code = code;
    constructor() {
      super(AUTH_ERROR_MESSAGES[code]);
    }
  };
}

export class InvalidCredentialsError extends authError(DomainErrorCode.InvalidCredentials) {}
export class SessionRequiredError extends authError(DomainErrorCode.SessionRequired) {}
export class SessionExpiredError extends authError(DomainErrorCode.SessionExpired) {}
export class PermissionDeniedError extends authError(DomainErrorCode.PermissionDenied) {}
export class PasswordChangeRequiredError extends authError(
  DomainErrorCode.PasswordChangeRequired,
) {}
export class UserNotFoundError extends authError(DomainErrorCode.UserNotFound) {}
export class InvalidCurrentPasswordError extends authError(
  DomainErrorCode.InvalidCurrentPassword,
) {}
export class WeakPasswordError extends authError(DomainErrorCode.WeakPassword) {}
export class PasswordReusedError extends authError(DomainErrorCode.PasswordReused) {}
export class SelfResetNotAllowedError extends authError(DomainErrorCode.SelfResetNotAllowed) {}
