import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../common/infrastructure/prisma.module';
import { AppConfigModule } from '../../../config/config.module';
import { AUTH_CORE_PROVIDERS } from '../../auth.providers';

/** Contexto mínimo de `npm run user:reset-password`: sin servidor HTTP. */
@Module({ imports: [AppConfigModule, PrismaModule], providers: AUTH_CORE_PROVIDERS })
export class ResetPasswordCliModule {}
