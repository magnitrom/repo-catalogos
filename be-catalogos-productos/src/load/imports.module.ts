import { Inject, Logger, Module, type OnApplicationBootstrap } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import type { PasswordHasher } from '../auth/application/password-hasher.port';
import type { Clock } from '../common/application/clock.port';
import { InjectionToken } from '../common/constants';
import { LogContext } from '../common/enums';
import { IMPORT_FILE_MESSAGES } from '../common/messages';
import { ImportEngine } from './application/import-engine';
import { ImportProgressTracker } from './application/import-progress';
import { ImportQueries } from './application/import-queries';
import type { ImportRegistry } from './application/import-registry.port';
import type { LoadRepository } from './application/load-repository.port';
import { StartImport } from './application/start-import.use-case';
import { CsvFileReader } from './infrastructure/csv-file-reader';
import { PrismaImportRegistry } from './infrastructure/prisma-import-registry';
import { PrismaLoadRepository } from './infrastructure/prisma-load-repository';
import { ImportsController } from './interfaces/http/imports.controller';

const { ImportRegistry: R, LoadRepository: L, PasswordHasher: H, Clock: C } = InjectionToken;

/**
 * Carga masiva por la web (diseño 015, ADR-023). Un solo `ImportProgressTracker` por proceso: lo
 * escribe el motor y lo lee el avance. Usa la sesión, los permisos, el hasher y el reloj de `auth`.
 */
@Module({
  imports: [AuthModule],
  controllers: [ImportsController],
  providers: [
    { provide: R, useClass: PrismaImportRegistry },
    { provide: L, useClass: PrismaLoadRepository },
    ImportProgressTracker,
    {
      provide: ImportEngine,
      inject: [L, H, C, ImportProgressTracker],
      useFactory: (
        repository: LoadRepository,
        hasher: PasswordHasher,
        clock: Clock,
        progress: ImportProgressTracker,
      ) => new ImportEngine(repository, hasher, clock, progress),
    },
    {
      provide: StartImport,
      inject: [ImportEngine, R, C],
      useFactory: (engine: ImportEngine, registry: ImportRegistry, clock: Clock) => {
        const logger = new Logger(LogContext.Imports);
        return new StartImport(new CsvFileReader(), engine, registry, clock, (id, error) =>
          logger.error(
            IMPORT_FILE_MESSAGES.backgroundFailure(id),
            error instanceof Error ? error.stack : String(error),
          ),
        );
      },
    },
    {
      provide: ImportQueries,
      inject: [R, ImportProgressTracker],
      useFactory: (registry: ImportRegistry, progress: ImportProgressTracker) =>
        new ImportQueries(registry, progress),
    },
  ],
})
export class ImportsModule implements OnApplicationBootstrap {
  constructor(
    @Inject(R) private readonly registry: ImportRegistry,
    @Inject(C) private readonly clock: Clock,
  ) {}

  /**
   * Una carga que quedó en proceso al detenerse la API no terminará nunca (diseño 015, 4.5). Si la
   * base no responde al arrancar, la API arranca igual (la salud lo informa) y queda en el log.
   */
  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.registry.failInterrupted(IMPORT_FILE_MESSAGES.interrupted, this.clock.now());
    } catch (error) {
      new Logger(LogContext.Imports).error(
        IMPORT_FILE_MESSAGES.recoveryFailed,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
