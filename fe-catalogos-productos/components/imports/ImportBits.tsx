'use client';

import { useTranslations } from 'next-intl';
import { ImportOutcome, ImportStatus } from '@/common/enums';
import { cx } from '@/common/utils';
import { OUTCOME_ORDER } from '@/core/imports/domain/import-batch';
import type { ImportBatch, OutcomeCounts } from '@/core/imports/domain/import-batch';

/** Color de cada resultado: siempre acompaña al texto, nunca lo reemplaza. */
export const OUTCOME_TONE: Record<ImportOutcome, { bar: string; chip: string }> = {
  [ImportOutcome.Accepted]: { bar: 'bg-success', chip: 'bg-success-soft text-success' },
  [ImportOutcome.Normalized]: { bar: 'bg-signal', chip: 'bg-signal-soft text-ink' },
  [ImportOutcome.AcceptedWithObservations]: {
    bar: 'bg-warn',
    chip: 'bg-warn-soft text-warn-ink',
  },
  [ImportOutcome.Rejected]: { bar: 'bg-danger', chip: 'bg-danger-soft text-danger-ink' },
};

/**
 * Las filas de la carga en una sola barra, un tramo por resultado y proporcional a su cantidad.
 * Es decorativa: las cifras se leen en el texto que la acompaña.
 */
export function OutcomeBar({
  counts,
  size = 'md',
  className,
}: {
  counts: OutcomeCounts;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const total = OUTCOME_ORDER.reduce((sum, o) => sum + counts[o], 0);
  return (
    <div
      aria-hidden="true"
      className={cx(
        'flex overflow-hidden rounded-full bg-line',
        size === 'sm' ? 'h-1.5' : size === 'md' ? 'h-2.5' : 'h-4',
        size === 'lg' && 'gap-0.5',
        className,
      )}
    >
      {total > 0 &&
        OUTCOME_ORDER.filter((o) => counts[o] > 0).map((o) => (
          <span
            key={o}
            className={cx('h-full min-w-1', OUTCOME_TONE[o].bar)}
            style={{ flexGrow: counts[o], flexBasis: 0 }}
          />
        ))}
    </div>
  );
}

export function OutcomeChip({ outcome }: { outcome: ImportOutcome }) {
  const t = useTranslations('imports.outcomeOne');
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-tag px-2 text-[12.5px] font-[650]',
        OUTCOME_TONE[outcome].chip,
      )}
    >
      <span aria-hidden="true" className={cx('size-1.5 rounded-full', OUTCOME_TONE[outcome].bar)} />
      {t(outcome)}
    </span>
  );
}

type StatusLook = 'processing' | 'completed' | 'completedWithRejections' | 'failed';

const STATUS_LOOK: Record<StatusLook, string> = {
  processing: 'border border-ink text-ink',
  completed: 'bg-success-soft text-success',
  completedWithRejections: 'bg-warn-soft text-warn-ink',
  failed: 'bg-danger-soft text-danger-ink',
};

export function statusLook(batch: Pick<ImportBatch, 'status' | 'outcomes'>): StatusLook {
  if (batch.status === ImportStatus.Processing) return 'processing';
  if (batch.status === ImportStatus.Failed) return 'failed';
  return batch.outcomes[ImportOutcome.Rejected] > 0 ? 'completedWithRejections' : 'completed';
}

/** Estado de la carga; una completada con rechazos se distingue de una limpia. */
export function StatusChip({ batch }: { batch: Pick<ImportBatch, 'status' | 'outcomes'> }) {
  const t = useTranslations('imports.status');
  const look = statusLook(batch);
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-[9px] text-[12.5px] font-[650]',
        STATUS_LOOK[look],
      )}
    >
      {look === 'processing' && (
        <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-ink" />
      )}
      {t(look)}
    </span>
  );
}

const number = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });

/** Tamaño de archivo legible: KB por debajo de 1 MB. */
export function useFileSize() {
  const t = useTranslations('imports.summary.size');
  return (bytes: number) =>
    bytes < 1024 * 1024
      ? t('kb', { value: number.format(Math.max(0.1, bytes / 1024)) })
      : t('mb', { value: number.format(bytes / (1024 * 1024)) });
}

export const formatCount = (value: number) => number.format(value);
