import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { Patterns, ProductLimits } from '../../../common/constants';
import { RouteParam } from '../../../common/enums';
import { ValidationFailedException } from '../../../common/http/validation-failed.exception';
import { VALIDATION_MESSAGES as V } from '../../../common/messages';

/** `:id` de producto: entero decimal positivo dentro de `int4`; si no, 400 con `details` en `id`. */
export function parseProductId(raw: string | undefined): number {
  const id = raw !== undefined && Patterns.NumericId.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id < 1 || id > ProductLimits.IdMax) {
    throw new ValidationFailedException([{ field: RouteParam.Id, message: V.positiveInteger() }]);
  }
  return id;
}

/**
 * Lee `:id` del texto crudo de la ruta. No es un pipe sobre `@Param` porque el `ValidationPipe`
 * global, con `transform`, convertiría antes `1e3` en 1000 y `1.5` en 1.5.
 */
export const ProductId = createParamDecorator((_: unknown, context: ExecutionContext) =>
  parseProductId(context.switchToHttp().getRequest<Request>().params[RouteParam.Id] as string),
);
