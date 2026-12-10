import type { Page, PageRequest } from '../../common/domain/page';
import type {
  ImportOutcome,
  ImportReason,
  ImportRowSortField,
  ImportRowsFilter,
  ImportSortField,
  ImportSource,
  ImportStatus,
} from '../../common/enums';
import type { ColumnNames } from '../domain/column-mapping';
import type { ReportRow } from './load-report.port';

/** Lo que se sabe de una carga al empezar. */
export interface NewImport {
  fileName: string;
  fileSize: number;
  source: ImportSource;
  uploadedBy: string;
  startedAt: Date;
  totalRows: number;
  mapping: ColumnNames;
  headers: string[];
}

/** Ficha de una carga en el histórico. Mientras procesa, los conteos están en cero. */
export interface ImportCard {
  id: number;
  fileName: string;
  fileSize: number;
  source: ImportSource;
  uploadedBy: string;
  startedAt: Date;
  finishedAt: Date | null;
  status: ImportStatus;
  totalRows: number;
  outcomes: Record<ImportOutcome, number>;
  products: { valid: number; inserted: number; existing: number };
  failure: string | null;
}

/** Ficha más el resto del resumen, el mapeo usado y el encabezado del archivo. */
export interface ImportDetail extends ImportCard {
  categories: number;
  subCategories: number;
  usersInserted: string[];
  rejectedByReason: Partial<Record<ImportReason, number>>;
  mapping: ColumnNames;
  headers: string[];
}

export interface ImportListQuery {
  /** Busca en nombre de archivo y usuario; solo dígitos (con `#` opcional) también por número. */
  q?: string;
  page: PageRequest<ImportSortField>;
}

export interface ImportRowsQuery {
  filter: ImportRowsFilter | ImportOutcome;
  /** Busca en el Id de origen y en las celdas originales. */
  q?: string;
  page: PageRequest<ImportRowSortField>;
}

/** Histórico de cargas (diseño 015, 4.1). */
export interface ImportRegistry {
  /** Registra la carga en proceso. Lanza `ImportInProgressError` si ya hay otra en proceso. */
  start(data: NewImport): Promise<ImportCard>;
  /** Marca la carga como fallida si sigue en proceso. */
  fail(id: number, failure: string, finishedAt: Date): Promise<void>;
  /** Marca como fallidas las que quedaron en proceso al detenerse la API; devuelve cuántas. */
  failInterrupted(failure: string, finishedAt: Date): Promise<number>;
  list(query: ImportListQuery): Promise<Page<ImportCard>>;
  find(id: number): Promise<ImportDetail | null>;
  /** Consulta liviana para el avance: sin conteos ni mapeo. */
  statusOf(id: number): Promise<{ status: ImportStatus; totalRows: number } | null>;
  rows(id: number, query: ImportRowsQuery): Promise<Page<ReportRow>>;
  allRows(id: number): Promise<ReportRow[]>;
}
