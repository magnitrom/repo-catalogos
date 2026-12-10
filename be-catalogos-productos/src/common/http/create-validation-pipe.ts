import { ValidationPipe, type ValidationError } from '@nestjs/common';
import { ERROR_MESSAGES } from '../messages';
import type { FieldError } from './error-body';
import { ValidationFailedException } from './validation-failed.exception';

/** Restricción con la que class-validator marca un campo que el DTO no declara. */
const UNKNOWN_FIELD_CONSTRAINT = 'whitelistValidation';

/** Aplana los errores anidados de class-validator a `{ field, message }` con la ruta del campo. */
function toFieldErrors(errors: ValidationError[], parent?: string): FieldError[] {
  return errors.flatMap((e) => {
    const field = parent ? `${parent}.${e.property}` : e.property;
    const own = Object.entries(e.constraints ?? {}).map(([constraint, message]) => ({
      field,
      message: constraint === UNKNOWN_FIELD_CONSTRAINT ? ERROR_MESSAGES.fieldNotAllowed : message,
    }));
    return [...own, ...toFieldErrors(e.children ?? [], field)];
  });
}

/** Validación global de DTO: descarta y rechaza campos no declarados, convierte tipos. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) => new ValidationFailedException(toFieldErrors(errors)),
  });
}
