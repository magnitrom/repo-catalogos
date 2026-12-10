import type { Page } from '@/core/shared/domain/table-query';
import type {
  ImportBatch,
  ImportHistoryQuery,
  ImportProgress,
  ImportReportFile,
  ImportRow,
  ImportRowQuery,
  ImportSummary,
} from '../domain/import-batch';
import { isMappingValid } from '../domain/import-field';
import type { ColumnMapping } from '../domain/import-field';
import type { ImportFile } from '../domain/import-file';
import type { ImportsGateway } from './imports.gateway';

/** Casos de uso de la carga masiva. */
export function createImportsUseCases(gateway: ImportsGateway) {
  return {
    listImports: (query: ImportHistoryQuery): Promise<Page<ImportBatch>> => gateway.history(query),
    getImport: (id: number): Promise<ImportSummary> => gateway.summary(id),
    listImportRows: (id: number, query: ImportRowQuery): Promise<Page<ImportRow>> =>
      gateway.rows(id, query),
    getImportProgress: (id: number): Promise<ImportProgress> => gateway.progress(id),
    downloadImportReport: (id: number): Promise<ImportReportFile> => gateway.report(id),
    /**
     * Sube el archivo tal cual con el mapeo elegido. La pantalla no deja llegar aquí con un mapeo
     * incompleto; la guarda evita que otro llamador lo envíe. Las reglas de cada fila son de la API.
     */
    startImport: (file: ImportFile, mapping: ColumnMapping): Promise<ImportBatch> => {
      if (!isMappingValid(mapping)) return Promise.reject(new Error('Incomplete column mapping'));
      return gateway.start({
        fileName: file.name,
        fileSize: file.size,
        text: file.text,
        delimiter: file.delimiter,
        headers: file.headers,
        mapping,
      });
    },
  };
}

export type ImportsUseCases = ReturnType<typeof createImportsUseCases>;
