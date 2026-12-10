import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { LogContext, LogLevel } from '../../../common/enums';
import { RESET_PASSWORD_CLI_MESSAGES as M } from '../../../common/messages';
import { ResetPassword } from '../../application/reset-password.use-case';
import { ResetPasswordCliModule } from './reset-password-cli.module';

/** Posición del usuario en `node reset-password.main.js <usuario>`. */
const USERNAME_ARG = 2;

/**
 * `npm run user:reset-password -- <usuario>` (ADR-006, ADR-020). Vía de soporte: puede restablecer
 * a cualquier usuario, incluido el único admin. Sale con 1 si no se aplicó.
 */
async function main(): Promise<void> {
  const username = process.argv[USERNAME_ARG];
  if (!username) {
    process.stderr.write(`${M.usage}\n`);
    process.exitCode = 1;
    return;
  }
  const app = await NestFactory.createApplicationContext(ResetPasswordCliModule, {
    logger: [LogLevel.Error, LogLevel.Warn],
  });
  try {
    const result = await app.get(ResetPassword).execute({ username });
    process.stdout.write(M.done(result.username, result.temporaryPassword));
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  new Logger(LogContext.ResetPassword).error(
    M.failed,
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
});
