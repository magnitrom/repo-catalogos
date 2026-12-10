import { STATUS_CODES } from 'node:http';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from '../domain/domain-error';
import { ERROR_MESSAGES, HTTP_STATUS_MESSAGES } from '../messages';
import { DOMAIN_ERROR_STATUS } from './domain-error-status';
import type { ErrorBody } from './error-body';
import type { RequestWithId } from './request-id.middleware';
import { ValidationFailedException } from './validation-failed.exception';

/**
 * Formato único de error (contrato, sección 4; ADR-008). Errores de negocio → su estado y mensaje
 * (y `details` si nombran un campo);
 * validación → 400 con `details`; excepciones del framework → mensaje en español por estado; lo
 * demás → 500 genérico con el detalle solo en el log, salvo `EXPOSE_ERROR_DETAILS`.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly exposeDetails: boolean) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<RequestWithId>();
    const response = http.getResponse<Response>();
    const body = this.toBody(exception, request.requestId);
    response.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, requestId: string): ErrorBody {
    if (exception instanceof DomainError) {
      const body = base(DOMAIN_ERROR_STATUS[exception.code], exception.message, requestId);
      if (exception.details) return { ...body, details: [...exception.details] };
      return exception.field
        ? { ...body, details: [{ field: exception.field, message: exception.message }] }
        : body;
    }
    if (exception instanceof ValidationFailedException) {
      return {
        ...base(exception.getStatus(), exception.message, requestId),
        details: exception.details,
      };
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return base(status, HTTP_STATUS_MESSAGES[status] ?? exception.message, requestId);
    }
    const error = exception instanceof Error ? exception : new Error(String(exception));
    this.logger.error(`[${requestId}] ${error.message}`, error.stack);
    const body = base(HttpStatus.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.unexpected, requestId);
    return this.exposeDetails ? { ...body, detail: error.message, stack: error.stack } : body;
  }
}

function base(statusCode: number, message: string, requestId: string): ErrorBody {
  return { statusCode, error: STATUS_CODES[statusCode] ?? '', message, requestId };
}
