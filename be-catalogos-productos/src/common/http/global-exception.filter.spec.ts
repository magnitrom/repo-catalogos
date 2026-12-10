import { ArgumentsHost, Logger, NotFoundException } from '@nestjs/common';
import { DuplicateUpcCodeError, ProductNotFoundError } from '../../products/domain/products.errors';
import { InvalidUpcCodeError } from '../../products/domain/upc-code';
import { GlobalExceptionFilter } from './global-exception.filter';
import { ValidationFailedException } from './validation-failed.exception';

interface Captured {
  status?: number;
  body?: Record<string, unknown>;
}

function hostFor(captured: Captured): ArgumentsHost {
  const response = {
    status(code: number) {
      captured.status = code;
      return this;
    },
    json(body: Record<string, unknown>) {
      captured.body = body;
      return this;
    },
  };
  const request = { requestId: 'req-1', method: 'GET', url: '/x' };
  return {
    switchToHttp: () => ({ getResponse: () => response, getRequest: () => request }),
  } as unknown as ArgumentsHost;
}

describe('GlobalExceptionFilter', () => {
  beforeEach(() => jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('responde 500 genérico sin detalle interno ante un error inesperado', () => {
    const captured: Captured = {};
    new GlobalExceptionFilter(false).catch(new Error('fallo de conexión'), hostFor(captured));
    expect(captured.status).toBe(500);
    expect(captured.body).toEqual({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Ocurrió un error inesperado',
      requestId: 'req-1',
    });
  });

  it('agrega el detalle técnico solo con EXPOSE_ERROR_DETAILS', () => {
    const captured: Captured = {};
    new GlobalExceptionFilter(true).catch(new Error('fallo de conexión'), hostFor(captured));
    expect(captured.body?.detail).toBe('fallo de conexión');
    expect(captured.body?.stack).toEqual(expect.stringContaining('Error: fallo de conexión'));
  });

  it('traduce un error de dominio a su estado con su mensaje', () => {
    const captured: Captured = {};
    new GlobalExceptionFilter(false).catch(new InvalidUpcCodeError('123'), hostFor(captured));
    expect(captured.status).toBe(400);
    expect(captured.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      requestId: 'req-1',
    });
    expect(captured.body?.message).toContain('"123"');
  });

  it('agrega details con el campo de un error de dominio que lo declara', () => {
    const captured: Captured = {};
    new GlobalExceptionFilter(false).catch(new DuplicateUpcCodeError(), hostFor(captured));
    expect(captured.status).toBe(409);
    expect(captured.body).toMatchObject({
      message: 'El código UPC ya existe',
      details: [{ field: 'upcCode', message: 'El código UPC ya existe' }],
    });
  });

  it('declara upcCode en details para un UPC inválido', () => {
    const captured: Captured = {};
    new GlobalExceptionFilter(false).catch(new InvalidUpcCodeError('123'), hostFor(captured));
    expect(captured.body?.details).toEqual([{ field: 'upcCode', message: captured.body?.message }]);
  });

  it('no agrega details a un error de dominio sin campo', () => {
    const captured: Captured = {};
    new GlobalExceptionFilter(false).catch(new ProductNotFoundError(), hostFor(captured));
    expect(captured.status).toBe(404);
    expect(captured.body?.message).toBe('El producto no existe');
    expect(captured.body).not.toHaveProperty('details');
  });

  it('conserva mensaje y details de una validación fallida', () => {
    const captured: Captured = {};
    const details = [{ field: 'username', message: 'es obligatorio' }];
    new GlobalExceptionFilter(false).catch(
      new ValidationFailedException(details),
      hostFor(captured),
    );
    expect(captured.status).toBe(400);
    expect(captured.body?.details).toEqual(details);
  });

  it('da un mensaje en español a las excepciones HTTP del framework', () => {
    const captured: Captured = {};
    new GlobalExceptionFilter(false).catch(
      new NotFoundException('Cannot GET /x'),
      hostFor(captured),
    );
    expect(captured.status).toBe(404);
    expect(captured.body?.message).toBe('El recurso solicitado no existe');
  });
});
