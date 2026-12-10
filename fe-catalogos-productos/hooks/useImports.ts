'use client';

import { useEffect, useState } from 'react';
import { UiTiming } from '@/common/constants';
import { ImportStatus } from '@/common/enums';
import type {
  ImportHistoryQuery,
  ImportProgress,
  ImportRowQuery,
  ImportSummary,
} from '@/core/imports/domain/import-batch';
import { useServices } from '@/lib/services/ServicesProvider';
import { useAsync } from './useAsync';
import { useSettledQuery } from './useTableQuery';

/** Una página del histórico de cargas, con búsqueda y orden. */
export function useImportHistory(query: ImportHistoryQuery) {
  const { imports } = useServices();
  const settled = useSettledQuery(query);
  const state = useAsync(() => imports.listImports(settled), [imports, settled]);
  return { ...state, query: settled };
}

/**
 * Resumen de una carga. Mientras se procesa, consulta solo el avance (sin el spinner central, la
 * pantalla muestra su propia barra) y, al terminar, pide el resumen completo sin volver al estado
 * de carga: la barra da paso a las cifras sin pasar por el esqueleto.
 */
export function useImportSummary(id: number) {
  const { imports } = useServices();
  const summary = useAsync(() => imports.getImport(id), [imports, id]);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [finished, setFinished] = useState<ImportSummary | null>(null);
  const current = finished?.id === id ? finished : summary.data;
  const processing = current?.status === ImportStatus.Processing;

  useEffect(() => {
    if (!processing) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = () => {
      imports.getImportProgress(id).then(
        (next) => {
          if (!active) return;
          setProgress(next);
          if (next.status === ImportStatus.Processing)
            timer = setTimeout(poll, UiTiming.ImportPollMs);
          else void imports.getImport(id).then((done) => active && setFinished(done));
        },
        () => active && (timer = setTimeout(poll, UiTiming.ImportPollMs)),
      );
    };
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [imports, id, processing]);

  return { ...summary, data: current, progress: processing ? progress : null };
}

/** Filas del reporte con búsqueda, orden, filtro por resultado y página. */
export function useImportRows(id: number, query: ImportRowQuery, enabled: boolean) {
  const { imports } = useServices();
  const settled = useSettledQuery(query);
  const state = useAsync(
    () => (enabled ? imports.listImportRows(id, settled) : new Promise<never>(() => {})),
    [imports, id, settled, enabled],
  );
  return { ...state, query: settled };
}
