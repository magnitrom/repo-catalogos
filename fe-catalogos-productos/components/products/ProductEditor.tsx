'use client';

import { useParams, useRouter } from 'next/navigation';
import { ButtonLink } from '@/components/ui/atoms/Button';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Alert } from '@/components/ui/molecules/Alert';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import { useToast } from '@/components/ui/organisms/ToastProvider';
import { useProduct } from '@/hooks/useProducts';
import * as api from '@/lib/api/client';
import { ApiRequestError } from '@/lib/api/errors';
import { useSession } from '@/lib/session/SessionProvider';
import { ProductForm } from './ProductForm';

const LEDE =
  'Código, categoría y subcategoría son obligatorios. El registro de alta y modificación lo pone el sistema al guardar.';

function NoPermission() {
  return (
    <Alert tone="info" title="No tienes permiso para esta acción.">
      Tu rol permite consultar productos. Si necesitas editarlos, pide acceso a un administrador.
    </Alert>
  );
}

/** Alta de producto (HU-02). */
export function NewProduct() {
  const { can } = useSession();
  const router = useRouter();
  const notify = useToast();

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Productos', href: '/products' }, { label: 'Nuevo producto' }]}
        title="Nuevo producto"
        lede={LEDE}
      />
      {can('products:create') ? (
        <ProductForm
          cancelHref="/products"
          onSubmit={async (input) => {
            const created = await api.createProduct(input);
            notify('Producto creado');
            router.push(`/products/${created.id}`);
          }}
        />
      ) : (
        <NoPermission />
      )}
    </>
  );
}

/** Edición de producto (HU-02). */
export function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const { can } = useSession();
  const router = useRouter();
  const notify = useToast();
  const product = useProduct(productId);

  const name = product.data?.upcDescription ?? `Producto ${productId}`;
  const header = (
    <PageHeader
      crumbs={[
        { label: 'Productos', href: '/products' },
        { label: name, href: `/products/${productId}` },
        { label: 'Editar' },
      ]}
      title="Editar producto"
      lede={LEDE}
    />
  );

  if (!can('products:update')) {
    return (
      <>
        {header}
        <NoPermission />
      </>
    );
  }
  if (product.status === 'loading') {
    return (
      <>
        {header}
        <div
          aria-hidden="true"
          className="grid max-w-3xl gap-6 rounded-panel border border-line bg-surface p-6"
        >
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
          <Skeleton className="h-11 w-1/2" />
        </div>
      </>
    );
  }
  if (product.status === 'error') {
    return product.error instanceof ApiRequestError && product.error.status === 404 ? (
      <EmptyState
        title="Este producto no existe"
        action={
          <ButtonLink href="/products" variant="secondary" size="sm">
            Volver a productos
          </ButtonLink>
        }
      />
    ) : (
      <ErrorState
        error={product.error}
        title="No se pudo cargar el producto."
        onRetry={product.reload}
      />
    );
  }

  return (
    <>
      {header}
      <ProductForm
        product={product.data}
        cancelHref={`/products/${productId}`}
        onSubmit={async (input) => {
          await api.updateProduct(productId, input);
          notify('Producto guardado');
          router.push(`/products/${productId}`);
        }}
      />
    </>
  );
}
