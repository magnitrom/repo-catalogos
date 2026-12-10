import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../../../auth/application/password-hasher.port';
import { BcryptPasswordHasher } from '../../../auth/infrastructure/bcrypt-password-hasher';
import { CLOCK, type Clock } from '../../../common/application/clock.port';
import { PrismaModule } from '../../../common/infrastructure/prisma.module';
import { SystemClock } from '../../../common/infrastructure/system-clock';
import { AppConfigModule } from '../../../config/config.module';
import { CATALOG_SOURCE, type CatalogSource } from '../../application/catalog-source.port';
import { LoadCatalog } from '../../application/load-catalog.use-case';
import { LOAD_REPORT, type LoadReport } from '../../application/load-report.port';
import { LOAD_REPOSITORY, type LoadRepository } from '../../application/load-repository.port';
import { CsvCatalogSource } from '../../infrastructure/csv-catalog-source';
import { JsonLoadReport } from '../../infrastructure/json-load-report';
import { PrismaLoadRepository } from '../../infrastructure/prisma-load-repository';

/** Carpeta de los reportes, relativa a la carpeta del proyecto (ignorada por git). */
const REPORTS_DIRECTORY = 'reports';

/** Contexto mínimo del comando `npm run db:load`: sin servidor HTTP (ADR-012). */
@Module({
  imports: [AppConfigModule, PrismaModule],
  providers: [
    {
      provide: CATALOG_SOURCE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new CsvCatalogSource(resolve(config.getOrThrow<string>('CSV_PATH'))),
    },
    { provide: LOAD_REPOSITORY, useClass: PrismaLoadRepository },
    { provide: LOAD_REPORT, useFactory: () => new JsonLoadReport(REPORTS_DIRECTORY) },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: CLOCK, useClass: SystemClock },
    {
      provide: LoadCatalog,
      inject: [CATALOG_SOURCE, LOAD_REPOSITORY, LOAD_REPORT, PASSWORD_HASHER, CLOCK],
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
