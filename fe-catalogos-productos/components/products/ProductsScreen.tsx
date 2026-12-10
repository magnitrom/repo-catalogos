'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AppRoute } from '@/common/constants';
import { Permission, QueryParam } from '@/common/enums';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { Icon } from '@/components/ui/atoms/Icon';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import { useProducts } from '@/hooks/useProducts';
import type { Product } from '@/core/products/domain/product';
import { filterProducts } from '@/core/products/domain/product';
import { useSession } from '@/lib/session/SessionProvider';
import { DeleteProductDialog } from './DeleteProductDialog';
import { ProductTable, ProductTableSkeleton } from './ProductTable';

/** Listado de productos (HU-02 admin, HU-04 manager), con el filtro del encabezado (`?q=`). */
export function ProductsScreen() {
  const t = useTranslations('products');
  const { can } = useSession();
  const router = useRouter();
  const q = useSearchParams().get(QueryParam.Search) ?? '';
  const products = useProducts();
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const canCreate = can(Permission.ProductsCreate);
  const all = products.data ?? [];
  const shown = filterProducts(all, q).sort((a, b) => a.id - b.id);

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

      {products.status === 'error' ? (
        <ErrorState error={products.error} title={t('loadFailed')} onRetry={products.reload} />
      ) : products.status === 'loading' ? (
        <ProductTableSkeleton />
      ) : (
        <>
          <div className="mb-3.5 flex min-h-9 items-center justify-between gap-3">
            <p className="text-sm text-muted tabular-nums" aria-live="polite">
              {q
                ? t('countFiltered', { shown: shown.length, total: all.length, query: q })
                : t('count', { total: all.length })}
            </p>
            {q && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.replace(AppRoute.Products, { scroll: false })}
              >
                <Icon name="x" />
                {t('clearSearch')}
              </Button>
            )}
          </div>
          {shown.length === 0 ? (
            q ? (
              <EmptyState title={t('noMatchTitle', { query: q })}>{t('noMatchBody')}</EmptyState>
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
            <ProductTable
              products={shown}
              canUpdate={can(Permission.ProductsUpdate)}
              canDelete={can(Permission.ProductsDelete)}
              onDelete={setToDelete}
            />
          )}
        </>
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
