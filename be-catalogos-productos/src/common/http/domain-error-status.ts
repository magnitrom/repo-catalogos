import { HttpStatus } from '@nestjs/common';
import { DomainErrorCode } from '../enums';

/** Estado HTTP de cada error de negocio. El dominio no conoce HTTP; esta tabla traduce. */
export const DOMAIN_ERROR_STATUS: Readonly<Record<DomainErrorCode, HttpStatus>> = {
  [DomainErrorCode.InvalidUpcCode]: HttpStatus.BAD_REQUEST,
  [DomainErrorCode.InvalidCsvHeader]: HttpStatus.BAD_REQUEST,
};
