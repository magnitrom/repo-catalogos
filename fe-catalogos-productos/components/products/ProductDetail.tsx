'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { AisleChip, ProductName, UpcCode } from '@/components/ui/atoms/Chips';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import { useProduct } from '@/hooks/useProducts';
import { ApiRequestError } from '@/lib/api/errors';
import { useSession } from '@/lib/session/SessionProvider';
import { AuditRecord } from './AuditRecord';
import { DeleteProductDialog } from './DeleteProductDialog';
import { ShelfLabel } from './ShelfLabel';

/** Detalle de producto (HU-02, HU-04). El manager ve lo mismo sin Editar ni Eliminar. */
export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const router = useRouter();
  const { can } = useSession();
  const product = useProduct(productId);
  const [confirming, setConfirming] = useState(false);

  if (product.status === 'loading') return <DetailSkeleton />;

  if (product.status === 'error') {
    if (product.error instanceof ApiRequestError && product.error.status === 404) {
      return (
        <EmptyState
          title="Este producto no existe"
          action={
            <ButtonLink href="/products" variant="secondary" size="sm">
              Volver a productos
            </ButtonLink>
          }
        >
          Puede que se haya eliminado. Búscalo en el listado.
        </EmptyState>
      );
    }
    return (
      <ErrorState
        error={product.error}
        title="No se pudo cargar el producto."
        onRetry={product.reload}
      />
    );
  }

  const p = product.data;
  const name = p.upcDescription ?? `Producto ${p.id}`;

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Productos', href: '/products' }, { label: name }]}
        title={<ProductName description={p.upcDescription} />}
        lede={`Producto ${p.id}`}
        actions={
          <>
            {can('products:update') && (
              <ButtonLink href={`/products/${p.id}/edit`} variant="secondary">
                <Icon name="pencil" />
                Editar
              </ButtonLink>
            )}
            {can('products:delete') && (
              <Button variant="secondary" destructive onClick={() => setConfirming(true)}>
                <Icon name="trash" />
                Eliminar
              </Button>
            )}
          </>
        }
      />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_400px]">
        <div>
          <dl className="grid overflow-hidden rounded-panel border border-line bg-surface sm:grid-cols-[180px_1fr]">
            <DetailRow label="Descripción">
              <ProductName description={p.upcDescription} />
            </DetailRow>
            <DetailRow label="Código UPC">
              <UpcCode value={p.upcCode} />
            </DetailRow>
            <DetailRow label="Categoría">
              <AisleChip code={p.categoryCode} />
            </DetailRow>
            <DetailRow label="Subcategoría" last>
              {p.subCategoryCode}
            </DetailRow>
          </dl>
          <h2 className="type-section mt-7 mb-3">Registro</h2>
          <AuditRecord product={p} />
        </div>
        <ShelfLabel
          upcCode={p.upcCode}
          description={p.upcDescription}
          categoryCode={p.categoryCode}
          subCategoryCode={p.subCategoryCode}
        />
      </div>
      <DeleteProductDialog
        product={confirming ? p : null}
        onClose={() => setConfirming(false)}
        onDeleted={() => router.replace('/products')}
      />
    </>
  );
}

function DetailRow({
  label,
  children,
  last,
}: {
  label: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  const border = last ? '' : 'border-b border-line';
  return (
    <>
      <dt
        className={`px-5 pt-3.5 text-sm font-semibold text-muted sm:py-3.5 ${border} max-sm:border-b-0`}
      >
        {label}
      </dt>
      <dd className={`px-5 pt-1 pb-3.5 font-[550] sm:py-3.5 ${border}`}>{children}</dd>
    </>
  );
}

function DetailSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-3 w-40" />
      <Skeleton className="mb-8 h-8 w-80" />
      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="grid gap-5 rounded-panel border border-line bg-surface p-5">
          <Skeleton className="w-2/3" />
          <Skeleton className="w-1/2" />
          <Skeleton className="w-1/3" />
          <Skeleton className="w-1/4" />
        </div>
        <div className="h-56 rounded-control border border-line border-t-[6px] border-t-signal bg-surface" />
      </div>
    </div>
  );
}
