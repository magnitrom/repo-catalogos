import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { API_VERSION, ApiSecurity } from '../constants';
import { CookieName, EnvKey, Route } from '../enums';
import { API_DOCS_MESSAGES } from '../messages';
import { createValidationPipe } from './create-validation-pipe';
import { GlobalExceptionFilter } from './global-exception.filter';
import { requestIdMiddleware } from './request-id.middleware';

/**
 * Configuración HTTP común a `main.ts` y a las pruebas e2e, para que las pruebas vean la misma API
 * que producción: requestId, cookies, CORS restringido (ADR-009), validación, errores y OpenAPI.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService);
  app.use(requestIdMiddleware);
  app.use(cookieParser());
  app.enableCors({ origin: [config.getOrThrow<string>(EnvKey.CorsOrigin)], credentials: true });
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(
    new GlobalExceptionFilter(config.getOrThrow<boolean>(EnvKey.ExposeErrorDetails)),
  );
  app.enableShutdownHooks();

  const document = new DocumentBuilder()
    .setTitle(API_DOCS_MESSAGES.title)
    .setDescription(API_DOCS_MESSAGES.description)
    .setVersion(API_VERSION)
    .addCookieAuth(CookieName.Access, undefined, ApiSecurity.Cookie)
    .addBearerAuth(undefined, ApiSecurity.Bearer)
    .build();
  SwaggerModule.setup(Route.Docs, app, () => SwaggerModule.createDocument(app, document));
}
