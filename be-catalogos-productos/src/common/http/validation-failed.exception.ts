import { BadRequestException } from '@nestjs/common';
import { ERROR_MESSAGES } from '../messages';
import type { FieldError } from './error-body';

/** 400 con la lista de campos inválidos; el filtro global la publica en `details`. */
export class ValidationFailedException extends BadRequestException {
  constructor(
    readonly details: FieldError[],
    message: string = ERROR_MESSAGES.validationFailed,
  ) {
    super(message);
  }
}
