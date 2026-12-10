'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Fragment, useId, useMemo, useState } from 'react';
import { QueryParam } from '@/common/enums';
import { cx } from '@/common/utils';
import { Button } from '@/components/ui/atoms/Button';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import { Tooltip } from '@/components/ui/atoms/Tooltip';
import { Pagination, SortableTh, Th } from '@/components/ui/molecules/DataTable';
import { SearchField } from '@/components/ui/molecules/SearchField';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import {
  DEFAULT_ROW_FILTER,
  IMPORT_ROW_FILTERS,
  IMPORT_ROW_SORT_KEYS,
  filterCount,
} from '@/core/imports/domain/import-batch';
import type {
  ImportRow,
  ImportRowFilter,
  ImportRowQuery,
  ImportSummary,
} from '@/core/imports/domain/import-batch';
import { IMPORT_FIELDS } from '@/core/imports/domain/import-field';
import { useImportRows } from '@/hooks/useImports';
import { useTableQuery } from '@/hooks/useTableQuery';
import { OUTCOME_TONE, OutcomeChip, formatCount } from './ImportBits';

const isFilter = (value: string | null): value is ImportRowFilter =>
  (IMPORT_ROW_FILTERS as readonly string[]).includes(value ?? '');

/** Valores del archivo frente a lo que se guardó, campo por campo; lo que cambió se resalta. */
function RowValues({ row, headers }: { row: ImportRow; headers: string[] }) {
  const t = useTranslations('imports');
  const aligned = row.original.length === IMPORT_FIELDS.length;
  if (!row.normalized || !aligned) {
    return (
      <div className="grid gap-2">
        <p className="text-sm font-[650] text-danger-ink">{t('summary.valuesRejected')}</p>
        <p className="text-[13px] text-muted">{t('summary.valuesExtra')}</p>
        <ol className="flex flex-wrap gap-1.5">
          {row.original.map((cell, i) => (
            <li
              key={i}
              className={cx(
                'rounded-tag border px-2 py-0.5 text-[12.5px]',
                i >= headers.length
                  ? 'border-danger-line bg-danger-soft'
                  : 'border-line bg-surface',
              )}
            >
              <span className="text-muted">{headers[i] ?? `#${i + 1}`}</span>{' '}
              <span className="whitespace-pre">{cell || t('summary.valueEmpty')}</span>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  const saved = row.normalized;
  return (
    <table className="w-full max-w-3xl border-collapse text-[13px]">
      <thead>
        <tr className="text-left text-muted">
          <th scope="col" className="py-1 pr-4 font-[650]">
            {t('summary.valuesField')}
          </th>
          <th scope="col" className="py-1 pr-4 font-[650]">
            {t('summary.valuesOriginal')}
          </th>
          <th scope="col" className="py-1 font-[650]">
            {t('summary.valuesSaved')}
          </th>
        </tr>
      </thead>
      <tbody>
        {IMPORT_FIELDS.map((f, i) => {
          const before = row.original[i] ?? '';
          const after = saved[f.key];
          const changed = String(after ?? '') !== before;
          return (
            <tr key={f.key} className="border-t border-line/70">
              <th scope="row" className="py-1 pr-4 text-left font-normal text-muted">
                {t(`fields.${f.key}`)}
              </th>
              <td className="py-1 pr-4">
                <span className="whitespace-pre">
                  {before === '' ? (
                    <em className="text-muted">{t('summary.valueEmpty')}</em>
                  ) : (
                    before
                  )}
                </span>
              </td>
              <td className="py-1">
                <span className={cx(changed && 'rounded-tag bg-signal-soft px-1 font-[650]')}>
                  {after === null || after === '' ? (
                    <em className="text-muted">{t('summary.valueEmpty')}</em>
                  ) : (
                    String(after)
                  )}
                </span>
                {changed && <span className="sr-only"> ({t('summary.changed')})</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/**
 * Detalle fila por fila: filtro por resultado (por defecto, las que tuvieron hallazgos), búsqueda,
 * orden y paginado en la URL. Cada fila se puede abrir para comparar el archivo con lo guardado.
 */
export function ImportRowsSection({ summary }: { summary: ImportSummary }) {
  const t = useTranslations('imports');
  const id = useId();
  const params = useSearchParams();
  const table = useTableQuery(IMPORT_ROW_SORT_KEYS);
  const raw = params.get(QueryParam.Outcome);
  const filter = isFilter(raw) ? raw : DEFAULT_ROW_FILTER;
  const query = useMemo<ImportRowQuery>(() => ({ ...table.query, filter }), [table.query, filter]);
  const rows = useImportRows(summary.id, query, true);
  const [open, setOpen] = useState<number | null>(null);
  const page = rows.data;
  const searched = rows.query.search;
  const nameOf = (row: ImportRow) => row.normalized?.upcDescription ?? row.original[1] ?? '';

  return (
    <section aria-labelledby={`${id}-title`} className="mt-8">
      <h2 id={`${id}-title`} className="text-[19px] font-bold">
        {t('summary.detailTitle')}
      </h2>

      <div
        role="group"
        aria-label={t('summary.filtersLabel')}
        className="mt-3 -mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
      >
        {IMPORT_ROW_FILTERS.map((f) => {
          const active = f === filter;
          const label =
            f === 'issues' || f === 'all' ? t(`summary.filter.${f}`) : t(`outcome.${f}`);
          return (
            <button
              key={f}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setOpen(null);
                table.setFilter(QueryParam.Outcome, f === DEFAULT_ROW_FILTER ? null : f);
              }}
              className={cx(
                'focus-ring inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-[650] whitespace-nowrap transition-colors duration-150',
                active
                  ? 'border-ink bg-ink text-white'
                  : 'border-line-strong bg-surface text-ink-2 hover:border-ink hover:text-ink',
              )}
            >
              {f !== 'issues' && f !== 'all' && (
                <span
                  aria-hidden="true"
                  className={cx('size-2 rounded-full', OUTCOME_TONE[f].bar)}
                />
              )}
              {label}
              <span className={cx('tabular-nums', active ? 'text-white/70' : 'text-muted')}>
                {formatCount(filterCount(summary.outcomes, f))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 mb-3.5">
        <SearchField
          value={table.query.search}
          onChange={table.setSearch}
          label={t('summary.searchLabel')}
          placeholder={t('summary.searchPlaceholder')}
          className="w-full sm:w-80"
        />
      </div>

      {rows.status === 'error' ? (
        <ErrorState error={rows.error} title={t('summary.rowsLoadFailed')} onRetry={rows.reload} />
      ) : !page ? (
        <div
          aria-hidden="true"
          className="grid gap-px overflow-hidden rounded-panel border border-line bg-line"
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-6 bg-surface px-3.5 py-4">
              <Skeleton className="w-10" />
              <Skeleton className="w-[28%]" />
              <Skeleton className="w-24" />
              <Skeleton className="hidden w-[30%] md:block" />
            </div>
          ))}
        </div>
      ) : page.total === 0 ? (
        searched ? (
          <EmptyState title={t('summary.rowsNoMatchTitle', { query: searched })}>
            {t('summary.rowsNoMatchBody')}
          </EmptyState>
        ) : (
          <EmptyState title={t('summary.rowsEmptyTitle')} />
        )
      ) : (
        <div className="animate-reveal">
          <div className="overflow-x-auto rounded-panel border border-line bg-surface">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="bg-surface-2 text-left text-[13px] text-muted">
                  <Th className="w-12">
                    <span className="sr-only">{t('summary.columns.expand')}</span>
                  </Th>
                  {(['line', 'sourceId'] as const).map((key) => (
                    <SortableTh
                      key={key}
                      label={t(`summary.columns.${key}`)}
                      sortKey={key}
                      sort={table.query.sort}
                      onSort={table.toggleSort}
                    />
                  ))}
                  <Th>{t('summary.columns.product')}</Th>
                  <SortableTh
                    label={t('summary.columns.outcome')}
                    sortKey="outcome"
                    sort={table.query.sort}
                    onSort={table.toggleSort}
                  />
                  <Th>{t('summary.columns.reasons')}</Th>
                  <Th>{t('summary.columns.persistence')}</Th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((row) => {
                  const expanded = open === row.line;
                  const detailId = `${id}-line-${row.line}`;
                  const toggleLabel = expanded
                    ? t('summary.hideValues', { line: row.line })
                    : t('summary.showValues', { line: row.line });
                  const name = nameOf(row);
                  return (
                    <Fragment key={row.line}>
                      <tr
                        className={cx(
                          'border-t border-line align-top transition-colors duration-150',
                          expanded ? 'bg-surface-2' : 'hover:bg-surface-2',
                        )}
                      >
                        <td className="px-2 py-2">
                          <Tooltip label={toggleLabel}>
                            <Button
                              variant="row"
                              iconOnly
                              aria-expanded={expanded}
                              aria-controls={detailId}
                              aria-label={toggleLabel}
                              onClick={() => setOpen(expanded ? null : row.line)}
                            >
                              <Icon
                                name="chevron"
                                className={cx(
                                  'transition-transform duration-200',
                                  expanded && 'rotate-90',
                                )}
                              />
                            </Button>
                          </Tooltip>
                        </td>
                        <td className="px-3.5 py-3 text-muted tabular-nums">{row.line}</td>
                        <td className="px-3.5 py-3 tabular-nums">{row.sourceId || '—'}</td>
                        <td className="max-w-64 px-3.5 py-3">
                          <span
                            className={cx(
                              'block truncate',
                              name ? 'font-semibold' : 'italic text-muted',
                            )}
                          >
                            {name || t('summary.noDescription')}
                          </span>
                          <span className="block truncate text-[12.5px] text-muted tabular-nums">
                            {row.normalized?.upcCode ?? row.original[2] ?? ''}
                          </span>
                        </td>
                        <td className="px-3.5 py-3">
                          <OutcomeChip outcome={row.outcome} />
                        </td>
                        <td className="px-3.5 py-3">
                          {row.reasons.length === 0 ? (
                            <span className="text-muted">{t('summary.noReasons')}</span>
                          ) : (
                            <ul className="grid gap-1.5">
                              {row.reasons.map((reason, i) => (
                                <li key={`${reason.code}-${i}`}>
                                  <span className="block font-[650]">
                                    {t(`reason.${reason.code}`)}
                                  </span>
                                  <span className="block text-[13px] leading-[18px] text-muted">
                                    {reason.message}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          {row.persistence ? (
                            t(`persistence.${row.persistence}`)
                          ) : (
                            <span className="text-muted">{t('persistence.none')}</span>
                          )}
                        </td>
                      </tr>
                      {expanded && (
                        <tr id={detailId} className="bg-surface-2">
                          <td />
                          <td colSpan={6} className="animate-reveal px-3.5 pt-1 pb-4">
                            <RowValues row={row} headers={summary.headers} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} onPage={table.setPage} onPageSize={table.setPageSize} />
        </div>
      )}
    </section>
  );
}
