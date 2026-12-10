import { INestApplication } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { hash } from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/infrastructure/prisma.service';
import { configureApp } from '../src/common/http/configure-app';
import type { ErrorBody } from '../src/common/http/error-body';

/** Arranca la API como en producción (`configureApp`), con ajustes opcionales del módulo. */
export async function startApp(
  customize: (b: TestingModuleBuilder) => TestingModuleBuilder = (b) => b,
): Promise<INestApplication<App>> {
  const moduleRef = await customize(Test.createTestingModule({ imports: [AppModule] })).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

/**
 * Crea usuarios propios de la prueba (nunca los del enunciado) con roles de `db:load`. Precondición:
 * base migrada y cargada.
 */
export async function createTestUser(
  app: INestApplication,
  username: string,
  password: string,
  roleCode: string,
  extra: { mustChangePassword?: boolean; active?: boolean } = {},
): Promise<void> {
  const prisma = app.get(PrismaService);
  const role = await prisma.role.findUniqueOrThrow({ where: { code: roleCode } });
  await prisma.user.deleteMany({ where: { username } });
  await prisma.user.create({
    data: { username, passwordHash: await hash(password, 4), roleId: role.id, ...extra },
  });
}

export async function deleteTestUsers(app: INestApplication, usernames: string[]): Promise<void> {
  await app.get(PrismaService).user.deleteMany({ where: { username: { in: usernames } } });
}

export function cookiesOf(res: request.Response): string[] {
  const raw = res.headers['set-cookie'] as unknown as string[] | string | undefined;
  return raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
}

/** `name=value` de una cookie para reenviarla en `Cookie`. */
export function cookie(res: request.Response, name: string): string {
  const found = cookiesOf(res).find((c) => c.startsWith(`${name}=`));
  if (!found) throw new Error(`No llegó la cookie ${name}`);
  return found.split(';')[0]!;
}

export const errorOf = (res: request.Response): ErrorBody => res.body as ErrorBody;
