'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AppRoute } from '@/common/constants';
import { Permission } from '@/common/enums';
import { ButtonLink } from '@/components/ui/atoms/Button';
import { Icon } from '@/components/ui/atoms/Icon';
import { Pagination, SortPicker } from '@/components/ui/molecules/DataTable';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { SearchField } from '@/components/ui/molecules/SearchField';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import { useProductsPage } from '@/hooks/useProducts';
import { useTableQuery } from '@/hooks/useTableQuery';
import { PRODUCT_SORT_KEYS } from '@/core/products/domain/product';
import type { Product } from '@/core/products/domain/product';
import { useSession } from '@/lib/session/SessionProvider';
import { DeleteProductDialog } from './DeleteProductDialog';
import { ProductTable, ProductTableSkeleton } from './ProductTable';

/**
 * Listado de productos (HU-02 admin, HU-04 manager): búsqueda rápida, orden por columna y
 * paginado, todo en la URL. La búsqueda comparte `?q=` con el buscador del encabezado.
 */
export function ProductsScreen() {
  const t = useTranslations('products');
  const { can } = useSession();
  const table = useTableQuery(PRODUCT_SORT_KEYS);
  const products = useProductsPage(table.query);
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const canCreate = can(Permission.ProductsCreate);
  const page = products.data;
  const searched = products.query.search;
  const sortOptions = PRODUCT_SORT_KEYS.map((key) => ({ key, label: t(`columns.${key}`) }));

  return (
    <>
      <PageHeader
        title={t('title')}
        lede={canCreate ? t('ledeEditor') : t('ledeReader')}
        actions={
          canCreate && (
            <ButtonLink href={AppRoute.NewProduct}>
              <Icon name="plus" />
              {t('new')}
            </ButtonLink>
          )
        }
      />

      <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <SearchField
          value={table.query.search}
          onChange={table.setSearch}
          label={t('searchLabel')}
          placeholder={t('searchPlaceholder')}
          className="w-full sm:w-80"
        />
        {page && (
          <p className="text-sm text-muted tabular-nums" aria-live="polite">
            {searched
              ? t('countFiltered', { total: page.total, query: searched })
              : t('count', { total: page.total })}
          </p>
        )}
        <SortPicker
          options={sortOptions}
          sort={table.query.sort}
          onChange={table.setSort}
          className="sm:ml-auto lg:hidden"
        />
      </div>

      {products.status === 'error' ? (
        <ErrorState error={products.error} title={t('loadFailed')} onRetry={products.reload} />
      ) : !page ? (
        <ProductTableSkeleton />
      ) : (
        <div className="animate-reveal">
          {page.total === 0 ? (
            searched ? (
              <EmptyState title={t('noMatchTitle', { query: searched })}>
                {t('noMatchBody')}
              </EmptyState>
            ) : (
              <EmptyState
                title={t('emptyTitle')}
                action={
                  canCreate && (
                    <ButtonLink href={AppRoute.NewProduct} size="sm">
                      <Icon name="plus" />
                      {t('new')}
                    </ButtonLink>
                  )
                }
              >
                {t.rich('emptyBody', { code: (chunks) => <code>{chunks}</code> })}
              </EmptyState>
            )
          ) : (
            <>
              <ProductTable
                products={page.items}
                canUpdate={can(Permission.ProductsUpdate)}
                canDelete={can(Permission.ProductsDelete)}
                onDelete={setToDelete}
                sort={table.query.sort}
                onSort={table.toggleSort}
              />
              <Pagination page={page} onPage={table.setPage} onPageSize={table.setPageSize} />
            </>
          )}
        </div>
      )}

      <DeleteProductDialog
        product={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={() => {
          setToDelete(null);
          products.reload();
        }}
      />
    </>
  );
}
