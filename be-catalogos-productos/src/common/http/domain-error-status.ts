import { HttpStatus } from '@nestjs/common';
import { DomainErrorCode } from '../enums';

/** Estado HTTP de cada error de negocio. El dominio no conoce HTTP; esta tabla traduce. */
export const DOMAIN_ERROR_STATUS: Readonly<Record<DomainErrorCode, HttpStatus>> = {
  [DomainErrorCode.InvalidUpcCode]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.InvalidCsvHeader]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.InvalidCredentials]: HttpStatus.UNAUTHORIZED,
  [DomainErrorCode.SessionRequired]: HttpStatus.UNAUTHORIZED,
  [DomainErrorCode.SessionExpired]: HttpStatus.UNAUTHORIZED,
  [DomainErrorCode.PermissionDenied]: HttpStatus.FORBIDDEN,
  [DomainErrorCode.PasswordChangeRequired]: HttpStatus.FORBIDDEN,
  [DomainErrorCode.UserNotFound]: HttpStatus.NOT_FOUND,
  [DomainErrorCode.InvalidCurrentPassword]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.WeakPassword]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.PasswordReused]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.SelfResetNotAllowed]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.RoleNotFound]: HttpStatus.NOT_FOUND,
  [DomainErrorCode.UnknownRole]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.RoleAlreadyExists]: HttpStatus.CONFLICT,
  [DomainErrorCode.RoleProtected]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.RoleInUse]: HttpStatus.CONFLICT,
  [DomainErrorCode.UnknownPermission]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.AdminOnlyPermission]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.UserAlreadyExists]: HttpStatus.CONFLICT,
  [DomainErrorCode.SelfModificationNotAllowed]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.LastActiveAdmin]: HttpStatus.CONFLICT,
};
