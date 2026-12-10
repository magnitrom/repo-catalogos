import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { Patterns } from '../constants';
import { HeaderName } from '../enums';

/** Petición con el identificador que la acompaña en logs y errores. */
export interface RequestWithId extends Request {
  requestId: string;
}

/**
 * Asigna el `requestId` antes que guards e interceptores, para que un 401 de un guard también lo
 * lleve. Reutiliza el `x-request-id` recibido solo si es un UUID (evita inyectar texto en el log).
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const received = req.header(HeaderName.RequestId);
  const requestId = received && Patterns.Uuid.test(received) ? received : randomUUID();
  (req as RequestWithId).requestId = requestId;
  res.setHeader(HeaderName.RequestId, requestId);
  next();
}
