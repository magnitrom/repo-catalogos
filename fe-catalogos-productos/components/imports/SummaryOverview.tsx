'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { ImportOutcome } from '@/common/enums';
import type { ImportReason } from '@/common/enums';
import { cx } from '@/common/utils';
import { OUTCOME_ORDER, loadedRows } from '@/core/imports/domain/import-batch';
import type { ImportSummary } from '@/core/imports/domain/import-batch';
import { IMPORT_FIELDS } from '@/core/imports/domain/import-field';
import { OUTCOME_TONE, OutcomeBar, formatCount } from './ImportBits';

const PANEL = 'rounded-panel border border-line bg-surface p-5';

/** Cifras de una carga terminada: resultado por fila, lo que quedó en la base y los rechazos. */
export function SummaryOverview({ summary }: { summary: ImportSummary }) {
  const t = useTranslations('imports');
  const id = useId();
  const o = summary.outcomes;
  const rejected = Object.entries(summary.rejectedByReason)
    .map(([code, count]) => ({ code: code as ImportReason, count: count ?? 0 }))
    .sort((a, b) => b.count - a.count);
  const maxRejected = Math.max(1, ...rejected.map((r) => r.count));

  return (
    <div className="grid gap-4">
      <section aria-labelledby={`${id}-rows`} className={PANEL}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id={`${id}-rows`} className="text-[17px] font-bold">
            {t('summary.rowsTitle')}
          </h2>
          <p className="text-sm text-muted tabular-nums">
            <strong className="text-ink">
              {t('summary.rowsTotal', { total: summary.totalRows })}
            </strong>{' '}
            {t('summary.loadedShare', {
              loaded: formatCount(loadedRows(o)),
              rejected: formatCount(o[ImportOutcome.Rejected]),
            })}
          </p>
        </div>
        <OutcomeBar counts={o} size="lg" className="mt-4" />
        <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          {OUTCOME_ORDER.map((outcome) => (
            <div key={outcome} className="flex gap-3">
              <span
                aria-hidden="true"
                className={cx('mt-1.5 h-9 w-1 shrink-0 rounded-full', OUTCOME_TONE[outcome].bar)}
              />
              <div>
                <dt className="text-sm font-[650] text-ink-2">{t(`outcome.${outcome}`)}</dt>
                <dd className="text-[30px] leading-9 font-bold tabular-nums">
                  {formatCount(o[outcome])}
                </dd>
                <dd className="mt-0.5 text-[13px] leading-[18px] text-muted">
                  {t(`outcomeHelp.${outcome}`)}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby={`${id}-db`} className={PANEL}>
          <h2 id={`${id}-db`} className="text-[17px] font-bold">
            {t('summary.dbTitle')}
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <dt className="text-sm text-muted">{t('summary.productsNew')}</dt>
              <dd className="text-[26px] leading-8 font-bold tabular-nums">
                {formatCount(summary.products.inserted)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('summary.productsExisting')}</dt>
              <dd className="text-[26px] leading-8 font-bold tabular-nums">
                {formatCount(summary.products.existing)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('summary.categories')}</dt>
              <dd className="text-lg font-bold tabular-nums">{formatCount(summary.categories)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('summary.subCategories')}</dt>
              <dd className="text-lg font-bold tabular-nums">
                {formatCount(summary.subCategories)}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-sm text-muted">{t('summary.usersInserted')}</dt>
              <dd className="mt-1.5">
                {summary.usersInserted.length === 0 ? (
                  <span className="text-sm text-muted">{t('summary.usersNone')}</span>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {summary.usersInserted.map((user) => (
                      <li
                        key={user}
                        className="inline-flex h-6 items-center rounded-tag border border-line bg-surface-2 px-2 text-[12.5px] text-ink-2"
                      >
                        {user}
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby={`${id}-rejected`} className={PANEL}>
          <h2 id={`${id}-rejected`} className="text-[17px] font-bold">
            {t('summary.rejectedTitle')}
          </h2>
          {rejected.length === 0 ? (
            <p className="mt-4 text-sm text-muted">{t('summary.rejectedNone')}</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {rejected.map(({ code, count }) => (
                <li
                  key={code}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
                >
                  <span className="text-sm">{t(`reason.${code}`)}</span>
                  <span className="text-sm font-[650] tabular-nums">{formatCount(count)}</span>
                  <span aria-hidden="true" className="col-span-2 h-1.5 rounded-full bg-danger-soft">
                    <span
                      className="block h-full rounded-full bg-danger"
                      style={{ width: `${(count / maxRejected) * 100}%` }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby={`${id}-mapping`} className={PANEL}>
        <h2 id={`${id}-mapping`} className="text-[17px] font-bold">
          {t('summary.mappingTitle')}
        </h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 xl:grid-cols-3">
          {IMPORT_FIELDS.map((f) => (
            <div
              key={f.key}
              className="flex items-baseline justify-between gap-3 border-b border-line py-1.5"
            >
              <dt className="text-muted">{t(`fields.${f.key}`)}</dt>
              <dd className={summary.mapping[f.key] ? 'font-[650]' : 'italic text-muted'}>
                {summary.mapping[f.key] ?? t('summary.mappingNone')}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
