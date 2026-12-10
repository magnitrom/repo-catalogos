import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/http/configure-app';
import type { ErrorBody } from '../src/common/http/error-body';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FRONT_ORIGIN = 'http://localhost:3001';

describe('Transversal (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('responde una ruta inexistente con el formato único de error y su requestId', async () => {
    const res = await request(app.getHttpServer()).get('/no-existe').expect(404);
    const body = res.body as ErrorBody;
    expect(body).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'El recurso solicitado no existe',
      requestId: expect.stringMatching(UUID) as string,
    });
    expect(res.headers['x-request-id']).toBe(body.requestId);
  });

  it('respeta un x-request-id UUID recibido y reemplaza uno que no lo es', async () => {
    const id = '4f0c2a1e-9b5d-4a6f-8c3e-2d7b1a9f0e11';
    const kept = await request(app.getHttpServer()).get('/health').set('x-request-id', id);
    expect(kept.headers['x-request-id']).toBe(id);
    const replaced = await request(app.getHttpServer())
      .get('/health')
      .set('x-request-id', 'no-es-un-uuid');
    expect(replaced.headers['x-request-id']).toMatch(UUID);
  });

  it('permite CORS con credenciales solo al origen del Front', async () => {
    const allowed = await request(app.getHttpServer())
      .options('/health')
      .set('Origin', FRONT_ORIGIN)
      .set('Access-Control-Request-Method', 'GET');
    expect(allowed.headers['access-control-allow-origin']).toBe(FRONT_ORIGIN);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');

    const denied = await request(app.getHttpServer())
      .options('/health')
      .set('Origin', 'http://evil.local')
      .set('Access-Control-Request-Method', 'GET');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('publica el documento OpenAPI', async () => {
    const res = await request(app.getHttpServer()).get('/docs-json').expect(200);
    expect((res.body as { openapi: string }).openapi).toMatch(/^3\./);
  });

  it('documenta upcDescription como texto en la entrada y la salida de productos', async () => {
    const res = await request(app.getHttpServer()).get('/docs-json').expect(200);
    const schemas = (
      res.body as {
        components: { schemas: Record<string, { properties: Record<string, { type?: string }> }> };
      }
    ).components.schemas;
    for (const name of ['ProductBodyDto', 'ProductPatchDto', 'ProductResponse']) {
      expect({ name, type: schemas[name]?.properties.upcDescription?.type }).toEqual({
        name,
        type: 'string',
      });
    }
  });
});
