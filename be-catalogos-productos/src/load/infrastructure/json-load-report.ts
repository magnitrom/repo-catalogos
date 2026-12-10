import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { LoadReport, LoadReportData } from '../application/load-report.port';

/**
 * Reporte de la carga en JSON, una fila por línea del CSV con su resultado y motivos (ADR-016).
 * El nombre lleva la fecha de generación sin dos puntos para que sea válido en Windows.
 */
export class JsonLoadReport implements LoadReport {
  constructor(private readonly directory: string) {}

  async write(report: LoadReportData): Promise<string> {
    await mkdir(this.directory, { recursive: true });
    const path = join(this.directory, `load-${report.generatedAt.replace(/:/g, '')}.json`);
    await writeFile(path, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    return path;
  }
}
