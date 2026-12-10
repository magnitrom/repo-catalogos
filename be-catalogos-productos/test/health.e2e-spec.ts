import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/infrastructure/prisma.service';

async function createApp(prismaOverride?: unknown): Promise<INestApplication<App>> {
  let builder = Test.createTestingModule({ imports: [AppModule] });
  if (prismaOverride) builder = builder.overrideProvider(PrismaService).useValue(prismaOverride);
  const app = (await builder.compile()).createNestApplication<INestApplication<App>>();
  await app.init();
  return app;
}

describe('GET /health (e2e)', () => {
  let app: INestApplication<App>;

  afterEach(() => app.close());

  it('responde 200 cuando la base de datos está disponible', async () => {
    app = await createApp();

    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', api: 'ok', database: 'ok' });
  });

  it('responde 503 cuando la base de datos no responde', async () => {
    app = await createApp({
      $queryRaw: () => Promise.reject(new Error('conexión rechazada')),
    });

    await request(app.getHttpServer())
      .get('/health')
      .expect(503)
      .expect({ status: 'error', api: 'ok', database: 'error' });
  });
});
