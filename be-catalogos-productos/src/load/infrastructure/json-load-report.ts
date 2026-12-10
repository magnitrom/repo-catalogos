import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import {
  DETAIL_SEPARATOR,
  FILE_ENCODING,
  FILE_NAME_FORBIDDEN_CHAR,
  LINE_BREAK,
  LoadSettings,
} from '../../common/constants';
import { ImportOutcome, LogContext } from '../../common/enums';
import { LOAD_CLI_MESSAGES } from '../../common/messages';
import type { LoadReport, LoadReportData } from '../application/load-report.port';

/** Resultados que el negocio debe revisar: además del archivo, van al log en `warn`. */
const OUTCOMES_TO_REVIEW: readonly ImportOutcome[] = [
  ImportOutcome.Rejected,
  ImportOutcome.AcceptedWithObservations,
];

/**
 * Reporte de la carga en JSON, una fila por línea del CSV con su resultado y motivos (ADR-016).
 * El nombre lleva la fecha de generación sin dos puntos para que sea válido en Windows.
 */
export class JsonLoadReport implements LoadReport {
  private readonly logger = new Logger(LogContext.Load);

  constructor(private readonly directory: string) {}

  async write(report: LoadReportData): Promise<string> {
    report.rows
      .filter((row) => OUTCOMES_TO_REVIEW.includes(row.outcome))
      .forEach((row) =>
        this.logger.warn(
          LOAD_CLI_MESSAGES.rowToReview(
            row.line,
            row.sourceId,
            row.outcome,
            row.reasons.map((r) => r.message).join(DETAIL_SEPARATOR),
          ),
        ),
      );
    await mkdir(this.directory, { recursive: true });
    const stamp = report.generatedAt.replaceAll(FILE_NAME_FORBIDDEN_CHAR, '');
    const path = join(
      this.directory,
      `${LoadSettings.ReportFilePrefix}${stamp}${LoadSettings.ReportFileExtension}`,
    );
    await writeFile(
      path,
      `${JSON.stringify(report, null, LoadSettings.ReportIndent)}${LINE_BREAK}`,
      FILE_ENCODING,
    );
    return path;
  }
}
