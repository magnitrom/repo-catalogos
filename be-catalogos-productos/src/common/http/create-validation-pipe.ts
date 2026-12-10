import { ValidationPipe, type ArgumentMetadata, type ValidationError } from '@nestjs/common';
import { NULL_CHAR, PayloadLimits } from '../constants';
import { ERROR_MESSAGES, VALIDATION_MESSAGES } from '../messages';
import type { FieldError } from './error-body';
import { ValidationFailedException } from './validation-failed.exception';

/** Restricción con la que class-validator marca un campo que el DTO no declara. */
const UNKNOWN_FIELD_CONSTRAINT = 'whitelistValidation';

/** Orígenes de datos del cliente que se revisan antes de validar. */
const CLIENT_INPUT: ReadonlySet<ArgumentMetadata['type']> = new Set(['body', 'query', 'param']);

/**
 * Aplana los errores anidados de class-validator a `{ field, message }` con la ruta del campo, sin
 * pares repetidos (`IsInt`, `Min` y `Max` pueden fallar juntos con el mismo mensaje).
 */
export function toFieldErrors(errors: ValidationError[], parent?: string): FieldError[] {
  const all = errors.flatMap((e): FieldError[] => {
    const field = parent ? `${parent}.${e.property}` : e.property;
    const own = Object.entries(e.constraints ?? {}).map(([constraint, message]) => ({
      field,
      message: constraint === UNKNOWN_FIELD_CONSTRAINT ? ERROR_MESSAGES.fieldNotAllowed : message,
    }));
    return [...own, ...toFieldErrors(e.children ?? [], field)];
  });
  const seen = new Set<string>();
  return all.filter(({ field, message }) => {
    const key = `${field}\n${message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Primer problema de la entrada que la validación no puede atender: un texto con el carácter nulo o
 * un anidamiento más profundo que `PayloadLimits.MaxDepth` (desbordaría la pila: 500). El recorrido
 * se corta en el límite, así que tampoco desborda.
 */
export function findInputProblem(value: unknown, path = '', depth = 0): FieldError | undefined {
  if (typeof value === 'string') {
    return value.includes(NULL_CHAR)
      ? { field: path, message: VALIDATION_MESSAGES.nullChar() }
      : undefined;
  }
  if (value === null || typeof value !== 'object') return undefined;
  if (depth >= PayloadLimits.MaxDepth) {
    return { field: path, message: VALIDATION_MESSAGES.tooDeep() };
  }
  for (const [key, child] of Object.entries(value)) {
    const found = findInputProblem(child, path ? `${path}.${key}` : key, depth + 1);
    if (found) return found;
  }
  return undefined;
}

/**
 * Validación global: rechaza el carácter nulo (PostgreSQL no lo admite) y el anidamiento excesivo
 * en cuerpo, query y parámetros, que responderían 500; descarta y rechaza campos no declarados y convierte tipos.
 */
class ApiValidationPipe extends ValidationPipe {
  override transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
    if (CLIENT_INPUT.has(metadata.type)) {
      const problem = findInputProblem(value, metadata.data ?? '');
      if (problem) throw new ValidationFailedException([problem]);
    }
    return super.transform(value, metadata) as Promise<unknown>;
  }
}

export function createValidationPipe(): ValidationPipe {
  return new ApiValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) => new ValidationFailedException(toFieldErrors(errors)),
  });
}
