import { ApiListParam, ApiRoute, MediaType, apiPath } from '@/common/constants';
import type { Page } from '@/core/shared/domain/table-query';
import type { HttpClient } from '@/core/shared/infrastructure/http-client';
import { listQueryString } from '@/core/shared/infrastructure/paged-list';
import type { ApiSortFields } from '@/core/shared/infrastructure/paged-list';
import type { ImportsGateway } from '../application/imports.gateway';
import type {
  ImportBatch,
  ImportHistoryQuery,
  ImportHistorySortKey,
  ImportProgress,
  ImportReportFile,
  ImportRequest,
  ImportRow,
  ImportRowQuery,
  ImportRowSortKey,
  ImportSummary,
} from '../domain/import-batch';

/** Columna del histórico → campo del contrato 1.4 para `?sort=`. */
const HISTORY_SORT: ApiSortFields<ImportHistorySortKey> = {
  started: { field: 'startedAt' },
  file: { field: 'fileName' },
  user: { field: 'uploadedBy' },
  rows: { field: 'totalRows' },
  rejected: { field: 'rejected' },
};

/** Columna del detalle → campo del contrato 1.4; `outcome` ordena por gravedad en la API. */
const ROW_SORT: ApiSortFields<ImportRowSortKey> = {
  line: { field: 'line' },
  sourceId: { field: 'sourceId' },
  outcome: { field: 'outcome' },
};

/**
 * Adaptador HTTP de la carga masiva (contrato 1.4, respuesta a SOL-002). La API valida el archivo y
 * el mapeo al recibirlo (400, 413, 409 si ya hay una carga en proceso) y procesa en segundo plano.
 */
export class HttpImportsGateway implements ImportsGateway {
  constructor(private readonly http: HttpClient) {}

  history(query: ImportHistoryQuery): Promise<Page<ImportBatch>> {
    return this.http.get<Page<ImportBatch>>(
      ApiRoute.Imports + listQueryString(query, HISTORY_SORT),
    );
  }

  summary(id: number): Promise<ImportSummary> {
    return this.http.get<ImportSummary>(apiPath.importBatch(id));
  }

  rows(id: number, query: ImportRowQuery): Promise<Page<ImportRow>> {
    const params = new URLSearchParams(listQueryString(query, ROW_SORT));
    params.set(ApiListParam.Outcome, query.filter);
    return this.http.get<Page<ImportRow>>(`${apiPath.importRows(id)}?${params.toString()}`);
  }

  /**
   * `multipart/form-data`: el archivo tal como se eligió y el mapeo campo → índice de columna. La
   * API detecta el separador por su cuenta (más `;` que `,` en el encabezado).
   */
  start(request: ImportRequest): Promise<ImportBatch> {
    const form = new FormData();
    form.append('file', new Blob([request.text], { type: 'text/csv' }), request.fileName);
    form.append('mapping', JSON.stringify(request.mapping));
    return this.http.post<ImportBatch>(ApiRoute.Imports, { body: form });
  }

  progress(id: number): Promise<ImportProgress> {
    return this.http.get<ImportProgress>(apiPath.importProgress(id));
  }

  /** El reporte es JSON; se descarga con el nombre que fija la API en `Content-Disposition`. */
  async report(id: number): Promise<ImportReportFile> {
    const data = await this.http.get<unknown>(apiPath.importReport(id));
    return {
      fileName: `carga-${id}-reporte.json`,
      mediaType: MediaType.Json,
      content: JSON.stringify(data, null, 2),
    };
  }
}
