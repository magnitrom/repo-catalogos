'use client';

import { useTranslations } from 'next-intl';
import { AppRoute, Env } from '@/common/constants';
import { DataSource, Permission } from '@/common/enums';
import { ButtonLink } from '@/components/ui/atoms/Button';
import { Icon } from '@/components/ui/atoms/Icon';
import { Alert } from '@/components/ui/molecules/Alert';
import { Pagination, SortPicker } from '@/components/ui/molecules/DataTable';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { SearchField } from '@/components/ui/molecules/SearchField';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import { IMPORT_HISTORY_SORT_KEYS } from '@/core/imports/domain/import-batch';
import { useImportHistory } from '@/hooks/useImports';
import { useTableQuery } from '@/hooks/useTableQuery';
import { useSession } from '@/lib/session/SessionProvider';
import { ImportHistorySkeleton, ImportHistoryTable } from './ImportHistoryTable';

/** Histórico de cargas masivas: búsqueda, orden y paginado en la URL, como el resto de las tablas. */
export function ImportsScreen() {
  const t = useTranslations('imports');
  const { can } = useSession();
  const table = useTableQuery(IMPORT_HISTORY_SORT_KEYS);
  const history = useImportHistory(table.query);
  const page = history.data;
  const searched = history.query.search;
  const sortOptions = IMPORT_HISTORY_SORT_KEYS.map((key) => ({
    key,
    label: t(`history.columns.${key}`),
  }));
  const newImport = (size?: 'sm') =>
    can(Permission.ImportsCreate) && (
      <ButtonLink href={AppRoute.NewImport} size={size}>
        <Icon name="upload" />
        {t('new')}
      </ButtonLink>
    );

  return (
    <>
      <PageHeader title={t('title')} lede={t('lede')} actions={newImport()} />

      {Env.importsSource === DataSource.Mock && (
        <div className="mb-4">
          <Alert tone="info">{t('mockNotice')}</Alert>
        </div>
      )}

      <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <SearchField
          value={table.query.search}
          onChange={table.setSearch}
          label={t('history.searchLabel')}
          placeholder={t('history.searchPlaceholder')}
          className="w-full sm:w-80"
        />
        {page && (
          <p className="text-sm text-muted tabular-nums" aria-live="polite">
            {searched
              ? t('history.countFiltered', { total: page.total, query: searched })
              : t('history.count', { total: page.total })}
          </p>
        )}
        <SortPicker
          options={sortOptions}
          sort={table.query.sort}
          onChange={table.setSort}
          className="sm:ml-auto lg:hidden"
        />
      </div>

      {history.status === 'error' ? (
        <ErrorState
          error={history.error}
          title={t('history.loadFailed')}
          onRetry={history.reload}
        />
      ) : !page ? (
        <ImportHistorySkeleton />
      ) : page.total === 0 ? (
        searched ? (
          <EmptyState title={t('history.noMatchTitle', { query: searched })}>
            {t('history.noMatchBody')}
          </EmptyState>
        ) : (
          <EmptyState title={t('history.emptyTitle')} action={newImport('sm')}>
            {t('history.emptyBody')}
          </EmptyState>
        )
      ) : (
        <div className="animate-reveal">
          <ImportHistoryTable
            batches={page.items}
            sort={table.query.sort}
            onSort={table.toggleSort}
          />
          <Pagination page={page} onPage={table.setPage} onPageSize={table.setPageSize} />
        </div>
      )}
    </>
  );
}
