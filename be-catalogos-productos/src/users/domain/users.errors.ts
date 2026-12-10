import { DomainError } from '../../common/domain/domain-error';
import { DomainErrorCode } from '../../common/enums';
import { USERS_ERROR_MESSAGES } from '../../common/messages';

type UsersErrorCode = keyof typeof USERS_ERROR_MESSAGES;

/** Error de la administración de usuarios y roles, con el texto centralizado de su código. */
abstract class UsersError extends DomainError {
  abstract override readonly code: UsersErrorCode;
}

function usersError<C extends UsersErrorCode>(code: C) {
  return class extends UsersError {
    readonly code = code;
    constructor() {
      super(USERS_ERROR_MESSAGES[code]);
    }
  };
}

export class RoleNotFoundError extends usersError(DomainErrorCode.RoleNotFound) {}
/** Rol del cuerpo de la petición que no existe: 400, la ruta sí existe. */
export class UnknownRoleError extends usersError(DomainErrorCode.UnknownRole) {}
export class RoleAlreadyExistsError extends usersError(DomainErrorCode.RoleAlreadyExists) {}
export class RoleProtectedError extends usersError(DomainErrorCode.RoleProtected) {}
export class RoleInUseError extends usersError(DomainErrorCode.RoleInUse) {}
export class UnknownPermissionError extends usersError(DomainErrorCode.UnknownPermission) {}
export class AdminOnlyPermissionError extends usersError(DomainErrorCode.AdminOnlyPermission) {}
export class UserAlreadyExistsError extends usersError(DomainErrorCode.UserAlreadyExists) {}
export class SelfModificationNotAllowedError extends usersError(
  DomainErrorCode.SelfModificationNotAllowed,
) {}
export class LastActiveAdminError extends usersError(DomainErrorCode.LastActiveAdmin) {}
