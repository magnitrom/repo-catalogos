import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { LoadCatalog } from '../../application/load-catalog.use-case';
import type { LoadSummary } from '../../application/load-report.port';
import { LoadCliModule } from './load-cli.module';

/** `npm run db:load`: carga inicial del CSV. Sale con código 1 si la carga no se aplicó. */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(LoadCliModule, {
    logger: ['error', 'warn'],
  });
  try {
    const summary = await app.get(LoadCatalog).execute();
    process.stdout.write(formatSummary(summary));
  } finally {
    await app.close();
  }
}

function formatSummary(s: LoadSummary): string {
  const rejected = Object.entries(s.rejectedByReason).map(([reason, n]) => `    ${reason}: ${n}`);
  return [
    'Carga inicial del catálogo',
    `  Filas leídas:                ${s.totalRows}`,
    `  Aceptadas:                   ${s.outcomes.accepted}`,
    `  Normalizadas:                ${s.outcomes.normalized}`,
    `  Aceptadas con observaciones: ${s.outcomes.accepted_with_observations}`,
    `  Rechazadas:                  ${s.outcomes.rejected}`,
    ...rejected,
    `  Categorías: ${s.categories} · Subcategorías: ${s.subCategories}`,
    `  Productos válidos: ${s.products.valid} · insertados: ${s.products.inserted} · ya existentes, sin cambios: ${s.products.existing}`,
    `  Usuarios creados: ${s.usersInserted.length ? s.usersInserted.join(', ') : 'ninguno (ya existían)'}`,
    `  Reporte por fila: ${s.reportPath}`,
    '',
  ].join('\n');
}

main().catch((error: unknown) => {
  new Logger('db:load').error(
    'La carga falló y no se aplicó ningún cambio.',
    error instanceof Error ? error.stack : String(error),
  );
  process.exitCode = 1;
});
