'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { Icon } from '@/components/ui/atoms/Icon';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import { useProducts } from '@/hooks/useProducts';
import type { Product } from '@/lib/contracts/types';
import { filterProducts } from '@/lib/format/search';
import { useSession } from '@/lib/session/SessionProvider';
import { DeleteProductDialog } from './DeleteProductDialog';
import { ProductTable, ProductTableSkeleton } from './ProductTable';

/** Listado de productos (HU-02 admin, HU-04 manager), con el filtro del encabezado (`?q=`). */
export function ProductsScreen() {
  const { can } = useSession();
  const router = useRouter();
  const q = useSearchParams().get('q') ?? '';
  const products = useProducts();
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const canCreate = can('products:create');
  const all = products.data ?? [];
  const shown = filterProducts(all, q).sort((a, b) => a.id - b.id);

  return (
    <>
      <PageHeader
        title="Productos"
        lede={
          canCreate
            ? 'Todos los productos del catálogo. Abre uno para ver su detalle.'
            : 'Todos los productos del catálogo. Tu rol permite consultarlos.'
        }
        actions={
          canCreate && (
            <ButtonLink href="/products/new">
              <Icon name="plus" />
              Nuevo producto
            </ButtonLink>
          )
        }
      />

      {products.status === 'error' ? (
        <ErrorState
          error={products.error}
          title="No se pudo cargar el listado."
          onRetry={products.reload}
        />
      ) : products.status === 'loading' ? (
        <ProductTableSkeleton />
      ) : (
        <>
          <div className="mb-3.5 flex min-h-9 items-center justify-between gap-3">
            <p className="text-sm text-muted tabular-nums" aria-live="polite">
              {q
                ? `${shown.length} de ${all.length} productos para «${q}»`
                : `${all.length} productos`}
            </p>
            {q && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.replace('/products', { scroll: false })}
              >
                <Icon name="x" />
                Limpiar búsqueda
              </Button>
            )}
          </div>
          {shown.length === 0 ? (
            q ? (
              <EmptyState title={`Ningún producto coincide con «${q}»`}>
                Prueba con otra palabra o con los dígitos del UPC.
              </EmptyState>
            ) : (
              <EmptyState
                title="El catálogo no tiene productos"
                action={
                  canCreate && (
                    <ButtonLink href="/products/new" size="sm">
                      <Icon name="plus" />
                      Nuevo producto
                    </ButtonLink>
                  )
                }
              >
                Carga el CSV inicial con <code>npm run db:load</code> en la API o crea el primero.
              </EmptyState>
            )
          ) : (
            <ProductTable
              products={shown}
              canUpdate={can('products:update')}
              canDelete={can('products:delete')}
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
