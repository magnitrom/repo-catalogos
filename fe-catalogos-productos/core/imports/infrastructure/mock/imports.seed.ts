import {
  ImportOutcome,
  ImportReason,
  ImportSource,
  ImportStatus,
  PersistenceStatus,
} from '@/common/enums';
import type { ImportRow } from '../../domain/import-batch';
import { IMPORT_FIELDS } from '../../domain/import-field';
import type { ImportFieldKey } from '../../domain/import-field';
import { INITIAL_LOAD_GENERATED_AT, INITIAL_LOAD_ROWS } from './initial-load.seed';
import type { SeedRow } from './initial-load.seed';

/** Encabezado del archivo de referencia (`data/productos.csv`). */
export const REFERENCE_HEADERS: string[] = IMPORT_FIELDS.map((f) => f.header);

function fromOriginal(original: string[]): ImportRow['normalized'] {
  const values = Object.fromEntries(IMPORT_FIELDS.map((f, i) => [f.key, original[i] ?? null]));
  const id = Number(values.sourceId);
  return {
    ...values,
    sourceId: Number.isInteger(id) ? id : values.sourceId,
    upcDescription: values.upcDescription || null,
  } as Record<ImportFieldKey, string | number | null>;
}

function toRow([line, sourceId, outcome, reasons, original, normalized, persistence]: SeedRow) {
  return {
    line,
    sourceId,
    outcome: outcome as ImportOutcome,
    reasons: reasons.map(([code, message]) => ({ code: code as ImportReason, message })),
    original,
    normalized:
      normalized === 0
        ? fromOriginal(original)
        : (normalized as Record<ImportFieldKey, string | number | null> | null),
    persistence: persistence as PersistenceStatus | null,
  } satisfies ImportRow;
}

/** Reporte de la segunda corrida de la CLI: todo ya existía y no se tocó (idempotente). */
const RERUN_ROWS: ImportRow[] = INITIAL_LOAD_ROWS.map(toRow);

/** La primera corrida dio de alta las mismas filas válidas. */
const FIRST_RUN_ROWS: ImportRow[] = RERUN_ROWS.map((row) => ({
  ...row,
  persistence: row.persistence && PersistenceStatus.Inserted,
}));

const POOL: Record<ImportOutcome, ImportRow[]> = {
  [ImportOutcome.Accepted]: [],
  [ImportOutcome.Normalized]: [],
  [ImportOutcome.AcceptedWithObservations]: [],
  [ImportOutcome.Rejected]: [],
};
for (const row of RERUN_ROWS) POOL[row.outcome].push(row);

/**
 * Filas creíbles para una carga de maquetación: se toman del reporte real según la cantidad de
 * cada resultado y se numeran de nuevo. Las primeras `inserted` válidas cuentan como nuevas.
 */
function sampleRows(counts: Record<ImportOutcome, number>, inserted: number): ImportRow[] {
  const picked = (Object.keys(counts) as ImportOutcome[]).flatMap((outcome) => {
    const pool = POOL[outcome];
    return Array.from({ length: counts[outcome] }, (_, i) => pool[i % pool.length]).filter(
      (row): row is ImportRow => row !== undefined,
    );
  });
  let fresh = inserted;
  return picked.map((row, i) => {
    let persistence = row.persistence;
    if (persistence) {
      persistence = fresh > 0 ? PersistenceStatus.Inserted : PersistenceStatus.Existing;
      fresh -= 1;
    }
    return { ...row, line: i + 2, persistence };
  });
}

export type FailureKey = 'restart' | 'database';

export interface SeedBatch {
  id: number;
  fileName: string;
  source: ImportSource;
  uploadedBy: string;
  startedAt: string;
  /** Segundos que tardó. */
  seconds: number;
  status: ImportStatus;
  rows: ImportRow[];
  /** Clave de `mockApi.importFailure` si la carga falló. */
  failure: FailureKey | null;
  /** Usuarios de prueba que sembró la carga: solo la primera, sobre la base vacía. */
  usersInserted?: string[];
}

const counts = (accepted: number, normalized: number, observed: number, rejected: number) => ({
  [ImportOutcome.Accepted]: accepted,
  [ImportOutcome.Normalized]: normalized,
  [ImportOutcome.AcceptedWithObservations]: observed,
  [ImportOutcome.Rejected]: rejected,
});

const web = (
  id: number,
  fileName: string,
  uploadedBy: string,
  startedAt: string,
  outcomes: Record<ImportOutcome, number>,
  inserted: number,
): SeedBatch => ({
  id,
  fileName,
  source: ImportSource.Web,
  uploadedBy,
  startedAt,
  seconds: 2 + Math.round(Object.values(outcomes).reduce((a, b) => a + b, 0) / 40),
  status: ImportStatus.Completed,
  rows: sampleRows(outcomes, inserted),
  failure: null,
});

const failed = (
  id: number,
  fileName: string,
  uploadedBy: string,
  startedAt: string,
  failure: FailureKey,
): SeedBatch => ({
  id,
  fileName,
  source: ImportSource.Web,
  uploadedBy,
  startedAt,
  seconds: 1,
  status: ImportStatus.Failed,
  rows: [],
  failure,
});

/** Histórico de maquetación: las dos corridas reales de la CLI y cargas web de ejemplo. */
export const IMPORT_HISTORY_SEED: SeedBatch[] = [
  {
    id: 1,
    fileName: 'productos.csv',
    source: ImportSource.Cli,
    uploadedBy: 'consola',
    startedAt: '2026-12-01T14:05:12Z',
    seconds: 4,
    status: ImportStatus.Completed,
    rows: FIRST_RUN_ROWS,
    failure: null,
    usersInserted: ['admin@prueba.local', 'manager@prueba.local'],
  },
  web(
    2,
    'altas-proveedor-lacteos.csv',
    'admin@prueba.local',
    '2026-12-02T15:30:41Z',
    counts(34, 2, 1, 3),
    30,
  ),
  web(
    3,
    'snacks-temporada.csv',
    'admin@prueba.local',
    '2026-12-03T10:12:09Z',
    counts(58, 0, 2, 1),
    52,
  ),
  failed(4, 'limpieza-enero.csv', 'admin@prueba.local', '2026-12-03T16:44:27Z', 'restart'),
  web(
    5,
    'panaderia-diciembre.csv',
    'admin@prueba.local',
    '2026-12-04T09:05:53Z',
    counts(22, 1, 0, 0),
    23,
  ),
  web(
    6,
    'bebidas-nuevas.csv',
    'admin@prueba.local',
    '2026-12-04T18:20:16Z',
    counts(75, 3, 4, 6),
    70,
  ),
  web(
    7,
    'reposicion-semanal.csv',
    'admin@prueba.local',
    '2026-12-05T11:00:02Z',
    counts(104, 0, 0, 0),
    0,
  ),
  web(8, 'altas-varias.csv', 'admin@prueba.local', '2026-12-06T13:37:45Z', counts(12, 1, 2, 9), 10),
  web(
    9,
    'snacks-importados.csv',
    'admin@prueba.local',
    '2026-12-07T08:49:31Z',
    counts(40, 2, 1, 2),
    41,
  ),
  failed(10, 'bebidas-energizantes.csv', 'admin@prueba.local', '2026-12-08T17:15:08Z', 'database'),
  web(
    11,
    'lacteos-ajuste.csv',
    'admin@prueba.local',
    '2026-12-09T10:02:19Z',
    counts(28, 3, 0, 1),
    5,
  ),
  {
    id: 12,
    fileName: 'productos.csv',
    source: ImportSource.Cli,
    uploadedBy: 'consola',
    startedAt: INITIAL_LOAD_GENERATED_AT,
    seconds: 3,
    status: ImportStatus.Completed,
    rows: RERUN_ROWS,
    failure: null,
  },
];
