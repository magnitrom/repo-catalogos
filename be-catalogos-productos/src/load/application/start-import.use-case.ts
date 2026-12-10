import type { Clock } from '../../common/application/clock.port';
import { ImportLimits } from '../../common/constants';
import { ImportPart, ImportSource } from '../../common/enums';
import { IMPORT_FILE_MESSAGES as M } from '../../common/messages';
import { resolveMapping } from '../domain/column-mapping';
import { InvalidImportFileError } from '../domain/imports.errors';
import type { ImportEngine } from './import-engine';
import type { ImportFileReader } from './import-file-reader.port';
import type { ImportCard, ImportRegistry } from './import-registry.port';

export interface StartImportInput {
  /** `undefined` si la petición no trajo la parte `file`. */
  file?: { name: string; size: number; content: Uint8Array };
  /** Texto JSON de campo → índice de columna; ausente o en blanco, el encabezado de referencia. */
  mapping?: string;
  uploadedBy: string;
}

export interface StartedImport {
  card: ImportCard;
  /** Termina cuando la carga queda `completed` o `failed`; nunca se rechaza. */
  completion: Promise<void>;
}

const fileProblem = (message: string) =>
  new InvalidImportFileError([{ field: ImportPart.File, message }]);

/**
 * Carga por la web (diseño 015, 4.3). Valida el archivo y el mapeo antes de guardar nada, registra
 * la carga en proceso y la procesa en segundo plano con el mismo motor que la consola.
 */
export class StartImport {
  constructor(
    private readonly reader: ImportFileReader,
    private readonly engine: ImportEngine,
    private readonly registry: ImportRegistry,
    private readonly clock: Clock,
    /** Recibe el error de una carga que falló en segundo plano, para el log. */
    private readonly onFailure: (importId: number, error: unknown) => void,
  ) {}

  async execute({ file, mapping, uploadedBy }: StartImportInput): Promise<StartedImport> {
    if (!file) throw fileProblem(M.missingFile);
    if (!file.name.toLowerCase().endsWith(ImportLimits.FileExtension)) {
      throw fileProblem(M.notCsv(ImportLimits.FileExtension));
    }
    if (file.size === 0) throw fileProblem(M.empty);
    const { headers, rows } = this.reader.read(file.content);
    if (headers.length === 0) throw fileProblem(M.empty);
    if (rows.length === 0) throw fileProblem(M.headerOnly);
    if (rows.length > ImportLimits.MaxRows) throw fileProblem(M.tooManyRows(ImportLimits.MaxRows));
    const resolved = resolveMapping(headers, mapping);
    if ('problems' in resolved) throw new InvalidImportFileError(resolved.problems);

    const card = await this.registry.start({
      fileName: file.name,
      fileSize: file.size,
      source: ImportSource.Web,
      uploadedBy,
      startedAt: this.clock.now(),
      totalRows: rows.length,
      mapping: resolved.names,
      headers,
    });
    const completion = this.engine.run(card.id, rows, resolved.layout).then(
      () => undefined,
      async (error: unknown) => {
        this.onFailure(card.id, error);
        await this.registry
          .fail(card.id, M.failed, this.clock.now())
          .catch((failError: unknown) => this.onFailure(card.id, failError));
      },
    );
    return { card, completion };
  }
}
