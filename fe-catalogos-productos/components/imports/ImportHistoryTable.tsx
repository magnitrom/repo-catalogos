'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { appPath } from '@/common/constants';
import { ImportOutcome, ImportStatus } from '@/common/enums';
import { formatUtc } from '@/common/utils';
import { ButtonLink } from '@/components/ui/atoms/Button';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import { Tooltip } from '@/components/ui/atoms/Tooltip';
import { SortableTh, Th } from '@/components/ui/molecules/DataTable';
import { loadedRows } from '@/core/imports/domain/import-batch';
import type { ImportBatch, ImportHistorySortKey } from '@/core/imports/domain/import-batch';
import type { SortState } from '@/core/shared/domain/table-query';
import { OutcomeBar, StatusChip, formatCount } from './ImportBits';

interface Props {
  batches: ImportBatch[];
  sort: SortState<ImportHistorySortKey> | null;
  onSort: (key: ImportHistorySortKey) => void;
}

/** Resultado de una carga: la barra y las cuatro cifras en texto, para leerlas sin el color. */
function ResultCell({ batch }: { batch: ImportBatch }) {
  const t = useTranslations('imports');
  if (batch.status !== ImportStatus.Completed) {
    return <span className="text-muted">{t('history.notProcessed')}</span>;
  }
  const o = batch.outcomes;
  return (
    <div className="grid w-40 gap-1.5">
      <OutcomeBar counts={o} size="sm" />
      <span className="sr-only">
        {t('history.resultLabel', {
          accepted: o[ImportOutcome.Accepted],
          normalized: o[ImportOutcome.Normalized],
          observed: o[ImportOutcome.AcceptedWithObservations],
          rejected: o[ImportOutcome.Rejected],
        })}
      </span>
      <span aria-hidden="true" className="flex gap-3 text-[12.5px] text-muted tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Icon name="check" className="size-3.5 text-success" />
          {formatCount(loadedRows(o))}
        </span>
        {o[ImportOutcome.Rejected] > 0 && (
          <span className="inline-flex items-center gap-1 text-danger">
            <Icon name="x" className="size-3.5" />
            {formatCount(o[ImportOutcome.Rejected])}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * Histórico de cargas: tabla con columnas ordenables en escritorio y tarjetas en móvil. Cada fila
 * lleva al resumen de su carga.
 */
export function ImportHistoryTable({ batches, sort, onSort }: Props) {
  const t = useTranslations('imports');
  const sortable = (key: ImportHistorySortKey, className?: string) => (
    <SortableTh
      key={key}
      label={t(`history.columns.${key}`)}
      sortKey={key}
      sort={sort}
      onSort={onSort}
      className={className}
    />
  );

  return (
    <>
      <div className="relative hidden overflow-x-auto rounded-panel border border-line bg-surface lg:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[13px] text-muted">
              {sortable('file')}
              {sortable('started')}
              {sortable('user')}
              {sortable('rows', 'text-right')}
              <Th>{t('history.columns.result')}</Th>
              {sortable('rejected', 'text-right')}
              <Th>{t('history.columns.status')}</Th>
              <Th className="text-right">
                <span className="sr-only">{t('history.columns.status')}</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => (
              <tr
                key={b.id}
                className="border-t border-line transition-colors duration-150 hover:bg-surface-2"
              >
                <td className="px-3.5 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <Icon name="file" className="text-muted" />
                    <span className="min-w-0">
                      <span className="block font-semibold">{b.fileName}</span>
                      <span className="block text-[12.5px] text-muted">
                        {t('history.batchNumber', { id: b.id })}, {t(`source.${b.source}`)}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="px-3.5 py-2.5 whitespace-nowrap text-ink-2 tabular-nums">
                  {formatUtc(b.startedAt)}
                </td>
                <td className="px-3.5 py-2.5">{b.uploadedBy}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums">
                  {formatCount(b.totalRows)}
                </td>
                <td className="px-3.5 py-2.5">
                  <ResultCell batch={b} />
                </td>
                <td className="px-3.5 py-2.5 text-right tabular-nums">
                  {b.status === ImportStatus.Completed ? (
                    <span
                      className={
                        b.outcomes[ImportOutcome.Rejected] > 0
                          ? 'font-[650] text-danger'
                          : 'text-muted'
                      }
                    >
                      {formatCount(b.outcomes[ImportOutcome.Rejected])}
                    </span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-3.5 py-2.5">
                  <StatusChip batch={b} />
                </td>
                <td className="px-3.5 py-2.5 text-right">
                  <Tooltip label={t('summary.crumb', { id: b.id })} align="end">
                    <ButtonLink
                      href={appPath.importBatch(b.id)}
                      variant="row"
                      iconOnly
                      aria-label={t('history.viewSummary', { name: b.fileName })}
                    >
                      <Icon name="eye" />
                    </ButtonLink>
                  </Tooltip>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-2 lg:hidden">
        {batches.map((b) => (
          <li key={b.id}>
            <Link
              href={appPath.importBatch(b.id)}
              aria-label={t('history.viewSummary', { name: b.fileName })}
              className="focus-ring block rounded-control border border-line bg-surface px-3.5 py-3 transition-colors duration-150 hover:border-line-strong"
            >
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate text-[15px] leading-5 font-[650]">
                    {b.fileName}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted tabular-nums">
                    {formatUtc(b.startedAt)}, {b.uploadedBy}
                  </span>
                </span>
                <StatusChip batch={b} />
              </span>
              {b.status === ImportStatus.Completed && (
                <span className="mt-2.5 block">
                  <OutcomeBar counts={b.outcomes} size="sm" />
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ImportHistorySkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-panel border border-line bg-surface">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="flex items-center gap-6 border-b border-line px-3.5 py-4 last:border-b-0"
        >
          <Skeleton className="w-[24%]" />
          <Skeleton className="w-28" />
          <Skeleton className="hidden w-16 sm:block" />
          <Skeleton className="hidden w-36 md:block" />
          <Skeleton className="ml-auto w-20" />
        </div>
      ))}
    </div>
  );
}
