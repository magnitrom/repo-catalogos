'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { OutcomeBar, StatusChip, formatCount } from '@/components/imports/ImportBits';
import { ButtonLink } from '@/components/ui/atoms/Button';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import type { ImportBatch } from '@/core/imports/domain/import-batch';
import type { ImportHistoryQuery } from '@/core/imports/domain/import-batch';
import { useImportHistory } from '@/hooks/useImports';
import { AppRoute, Env, appPath } from '@/common/constants';
import { DataSource, ImportOutcome, ImportStatus, Permission } from '@/common/enums';
import { cx, formatUtcDate } from '@/common/utils';
import { useSession } from '@/lib/session/SessionProvider';

/** La carga más reciente: el historial ya llega del más nuevo al más viejo. */
const LATEST: ImportHistoryQuery = { search: '', sort: null, page: 1, pageSize: 1 };

/**
 * De dónde salen los datos del catálogo: la base (vía API) o la maquetación, y la última carga
 * masiva que los alimentó, con acceso a cargar más. Responde al «¿estos datos son los reales?»
 * antes de que alguien tenga que preguntarlo.
 */
export function DataOrigin() {
  const t = useTranslations('catalog.origin');
  const { can } = useSession();
  const live = Env.catalogSource === DataSource.Api;
  // El historial es exclusivo de admin (`imports:read`): sin el permiso no se pide, la API daría 403.
  const canRead = can(Permission.ImportsRead);

  return (
    <section
      aria-label={t('title')}
      className="mb-5 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-panel border border-line bg-surface px-5 py-4"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cx(
            'grid size-9 shrink-0 place-items-center rounded-control',
            live ? 'bg-success-soft text-success' : 'bg-warn-soft text-warn',
          )}
        >
          <Icon name={live ? 'check' : 'alert'} />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-[650]">{live ? t('live') : t('mock')}</p>
          <p className="text-[13px] text-muted">{live ? t('liveHelp') : t('mockHelp')}</p>
        </div>
      </div>

      {canRead && (
        <div className="min-w-0 flex-1 basis-[280px] border-line sm:border-l sm:pl-8">
          <LatestLoadSlot />
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        {canRead && (
          <ButtonLink href={AppRoute.Imports} variant="secondary" size="sm">
            {t('history')}
          </ButtonLink>
        )}
        {can(Permission.ImportsCreate) && (
          <ButtonLink href={AppRoute.NewImport} size="sm">
            <Icon name="upload" />
            {t('bulkLoad')}
          </ButtonLink>
        )}
      </div>
    </section>
  );
}

function LatestLoadSlot() {
  const t = useTranslations('catalog.origin');
  const history = useImportHistory(LATEST);
  const latest = history.data?.items[0];
  if (history.status === 'loading') {
    return (
      <div aria-hidden="true" className="grid gap-2.5">
        <Skeleton className="w-56" />
        <Skeleton className="h-1.5 w-40" />
      </div>
    );
  }
  return latest ? (
    <LatestLoad batch={latest} />
  ) : (
    <p className="text-sm text-muted">{t('noLoads')}</p>
  );
}

function LatestLoad({ batch }: { batch: ImportBatch }) {
  const t = useTranslations('catalog.origin');
  const rejected = batch.outcomes[ImportOutcome.Rejected];
  const loaded = batch.totalRows - rejected;
  const done = batch.status === ImportStatus.Completed;
  return (
    <div className="grid gap-2">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="text-muted">{t('latest')}</span>
        <Link
          href={appPath.importBatch(batch.id)}
          className="focus-ring rounded-tag font-semibold underline-offset-2 hover:underline"
        >
          {batch.fileName}
        </Link>
        <span className="text-muted tabular-nums">{formatUtcDate(batch.startedAt)}</span>
        {!done && <StatusChip batch={batch} />}
        {Env.importsSource === DataSource.Mock && (
          <span className="rounded-tag bg-info-soft px-1.5 py-0.5 text-[12px] font-semibold text-ink-2">
            {t('simulated')}
          </span>
        )}
      </p>
      {done && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <OutcomeBar counts={batch.outcomes} size="sm" className="w-36" />
          <span className="text-[13px] text-muted tabular-nums">
            {t('outcome', { loaded: formatCount(loaded), rejected: formatCount(rejected) })}
          </span>
        </div>
      )}
    </div>
  );
}
