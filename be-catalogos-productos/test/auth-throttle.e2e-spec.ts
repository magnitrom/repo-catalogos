import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { errorOf, startApp } from './e2e-helpers';

describe('Límite de intentos de login (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await startApp();
  });

  afterAll(() => app.close());

  it('el sexto intento en un minuto responde 429 con el formato único', async () => {
    const attempt = () =>
      request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: 'nadie@prueba.local', password: 'x' });
    for (let i = 0; i < 5; i++) await attempt().expect(401);
    const blocked = await attempt().expect(429);
    expect(errorOf(blocked)).toMatchObject({
      statusCode: 429,
      message: 'Demasiados intentos. Espera un minuto e inténtalo de nuevo',
      requestId: expect.any(String) as string,
    });
  });
});
