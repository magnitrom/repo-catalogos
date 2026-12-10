import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PasswordHasher } from '../../../auth/application/password-hasher.port';
import { BcryptPasswordHasher } from '../../../auth/infrastructure/bcrypt-password-hasher';
import type { Clock } from '../../../common/application/clock.port';
import { InjectionToken, LoadSettings } from '../../../common/constants';
import { EnvKey } from '../../../common/enums';
import { PrismaModule } from '../../../common/infrastructure/prisma.module';
import { SystemClock } from '../../../common/infrastructure/system-clock';
import { AppConfigModule } from '../../../config/config.module';
import type { CatalogSource } from '../../application/catalog-source.port';
import { LoadCatalog } from '../../application/load-catalog.use-case';
import type { LoadReport } from '../../application/load-report.port';
import type { LoadRepository } from '../../application/load-repository.port';
import { CsvCatalogSource } from '../../infrastructure/csv-catalog-source';
import { JsonLoadReport } from '../../infrastructure/json-load-report';
import { PrismaLoadRepository } from '../../infrastructure/prisma-load-repository';

/** Contexto mínimo del comando `npm run db:load`: sin servidor HTTP (ADR-012). */
@Module({
  imports: [AppConfigModule, PrismaModule],
  providers: [
    {
      provide: InjectionToken.CatalogSource,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new CsvCatalogSource(resolve(config.getOrThrow<string>(EnvKey.CsvPath))),
    },
    { provide: InjectionToken.LoadRepository, useClass: PrismaLoadRepository },
    {
      provide: InjectionToken.LoadReport,
      useFactory: () => new JsonLoadReport(LoadSettings.ReportsDirectory),
    },
    { provide: InjectionToken.PasswordHasher, useClass: BcryptPasswordHasher },
    { provide: InjectionToken.Clock, useClass: SystemClock },
    {
      provide: LoadCatalog,
      inject: [
        InjectionToken.CatalogSource,
        InjectionToken.LoadRepository,
        InjectionToken.LoadReport,
        InjectionToken.PasswordHasher,
        InjectionToken.Clock,
      ],
      useFactory: (
        source: CatalogSource,
        repository: LoadRepository,
        report: LoadReport,
        hasher: PasswordHasher,
        clock: Clock,
      ) => new LoadCatalog(source, repository, report, hasher, clock),
    },
  ],
})
export class LoadCliModule {}
