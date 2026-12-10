import type { Clock } from '../../common/application/clock.port';
import { ImportLimits } from '../../common/constants';
import { toIsoUtc } from '../../common/domain/iso-date';
import { ImportSource } from '../../common/enums';
import { IMPORT_FILE_MESSAGES } from '../../common/messages';
import { resolveMapping } from '../domain/column-mapping';
import { InvalidImportFileError } from '../domain/imports.errors';
import type { CatalogSource } from './catalog-source.port';
import type { ImportEngine } from './import-engine';
import type { ImportRegistry } from './import-registry.port';
import type { LoadReport, LoadSummary } from './load-report.port';

/**
 * Carga inicial del catálogo por consola (HU-01, ADR-012, ADR-016). Usa el mismo motor que la web,
 * queda en el histórico con `source: cli` y además deja el reporte JSON en `reports/`.
 */
export class LoadCatalog {
  constructor(
    private readonly source: CatalogSource,
    private readonly engine: ImportEngine,
    private readonly registry: ImportRegistry,
    private readonly report: LoadReport,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<LoadSummary> {
    const file = await this.source.read();
    const mapping = resolveMapping(file.headers, undefined);
    if ('problems' in mapping) throw new InvalidImportFileError(mapping.problems);
    const card = await this.registry.start({
      fileName: file.fileName,
      fileSize: file.fileSize,
      source: ImportSource.Cli,
      uploadedBy: ImportLimits.CliUploader,
      startedAt: this.clock.now(),
      totalRows: file.rows.length,
      mapping: mapping.names,
      headers: file.headers,
    });
    let result;
    try {
      result = await this.engine.run(card.id, file.rows, mapping.layout);
    } catch (error) {
      await this.registry.fail(card.id, IMPORT_FILE_MESSAGES.failed, this.clock.now());
      throw error;
    }
    const reportPath = await this.report.write({
      generatedAt: toIsoUtc(this.clock.now()),
      summary: result.summary,
      rows: result.rows,
    });
    return { ...result.summary, reportPath };
  }
}
