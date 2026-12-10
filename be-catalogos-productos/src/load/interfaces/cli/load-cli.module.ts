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
import { ImportEngine } from '../../application/import-engine';
import type { ImportRegistry } from '../../application/import-registry.port';
import { ImportProgressTracker } from '../../application/import-progress';
import { CsvCatalogSource } from '../../infrastructure/csv-catalog-source';
import { PrismaImportRegistry } from '../../infrastructure/prisma-import-registry';
import { JsonLoadReport } from '../../infrastructure/json-load-report';
import { PrismaLoadRepository } from '../../infrastructure/prisma-load-repository';

/**
 * Contexto mínimo del comando `npm run db:load`: sin servidor HTTP (ADR-012). Registra la carga en
 * el histórico como `source: cli` (ADR-023).
 */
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
    { provide: InjectionToken.ImportRegistry, useClass: PrismaImportRegistry },
    {
      provide: ImportEngine,
      inject: [InjectionToken.LoadRepository, InjectionToken.PasswordHasher, InjectionToken.Clock],
      useFactory: (repository: LoadRepository, hasher: PasswordHasher, clock: Clock) =>
        new ImportEngine(repository, hasher, clock, new ImportProgressTracker()),
    },
    {
      provide: LoadCatalog,
      inject: [
        InjectionToken.CatalogSource,
        ImportEngine,
        InjectionToken.ImportRegistry,
        InjectionToken.LoadReport,
        InjectionToken.Clock,
      ],
      useFactory: (
        source: CatalogSource,
        engine: ImportEngine,
        registry: ImportRegistry,
        report: LoadReport,
        clock: Clock,
      ) => new LoadCatalog(source, engine, registry, report, clock),
    },
  ],
})
export class LoadCliModule {}
