import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { INDENT, LINE_BREAK, LoadSettings } from '../../../common/constants';
import { ImportOutcome, LogContext, LogLevel, type ImportReason } from '../../../common/enums';
import { IMPORT_REASON_LABELS, LOAD_CLI_MESSAGES as M } from '../../../common/messages';
import { LoadCatalog } from '../../application/load-catalog.use-case';
import type { LoadSummary } from '../../application/load-report.port';
import { LoadCliModule } from './load-cli.module';

/** `npm run db:load`: carga inicial del CSV. Sale con código 1 si la carga no se aplicó. */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(LoadCliModule, {
    logger: [LogLevel.Error, LogLevel.Warn],
  });
  try {
    const summary = await app.get(LoadCatalog).execute();
    process.stdout.write(formatSummary(summary));
  } finally {
    await app.close();
  }
}

const line = (label: string, value: number): string =>
  `${INDENT}${`${label}:`.padEnd(LoadSettings.SummaryLabelWidth)} ${value}`;

function formatSummary(s: LoadSummary): string {
  const rejected = (Object.entries(s.rejectedByReason) as [ImportReason, number][])
    .map(([code, n]) => [IMPORT_REASON_LABELS[code], n] as const)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, n]) => `${INDENT}${INDENT}${label}: ${n}`);
  return [
    M.title,
    line(M.totalRows, s.totalRows),
    line(M.accepted, s.outcomes[ImportOutcome.Accepted]),
    line(M.normalized, s.outcomes[ImportOutcome.Normalized]),
    line(M.acceptedWithObservations, s.outcomes[ImportOutcome.AcceptedWithObservations]),
    line(M.rejected, s.outcomes[ImportOutcome.Rejected]),
    ...rejected,
    `${INDENT}${M.catalogs(s.categories, s.subCategories)}`,
    `${INDENT}${M.products(s.products.valid, s.products.inserted, s.products.existing)}`,
    `${INDENT}${M.usersInserted(s.usersInserted)}`,
    `${INDENT}${M.reportPath(s.reportPath)}`,
    '',
  ].join(LINE_BREAK);
}

main().catch((error: unknown) => {
  new Logger(LogContext.Load).error(M.failed, error instanceof Error ? error.stack : String(error));
  process.exitCode = 1;
});
