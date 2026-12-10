'use client';

import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AppRoute, appPath } from '@/common/constants';
import { HttpStatus, Permission } from '@/common/enums';
import { isApiError } from '@/core/shared/domain/api-error';
import { ButtonLink } from '@/components/ui/atoms/Button';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Alert } from '@/components/ui/molecules/Alert';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import { useToast } from '@/components/ui/organisms/ToastProvider';
import { useProduct } from '@/hooks/useProducts';
import { useServices } from '@/lib/services/ServicesProvider';
import { useSession } from '@/lib/session/SessionProvider';
import { ProductForm } from './ProductForm';

function NoPermission() {
  const t = useTranslations('errors');
  return (
    <Alert tone="info" title={t('actionForbiddenTitle')}>
      {t('actionForbiddenBody')}
    </Alert>
  );
}

/** Alta de producto (HU-02). */
export function NewProduct() {
  const t = useTranslations();
  const { products } = useServices();
  const { can } = useSession();
  const router = useRouter();
  const notify = useToast();

  return (
    <>
      <PageHeader
        crumbs={[
          { label: t('products.title'), href: AppRoute.Products },
          { label: t('productForm.newTitle') },
        ]}
        title={t('productForm.newTitle')}
        lede={t('productForm.lede')}
      />
      {can(Permission.ProductsCreate) ? (
        <ProductForm
          cancelHref={AppRoute.Products}
          onSubmit={async (input) => {
            const created = await products.createProduct(input);
            notify(t('productForm.created'));
            router.push(appPath.product(created.id));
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
  const t = useTranslations();
  const { products } = useServices();
  const { can } = useSession();
  const router = useRouter();
  const notify = useToast();
  const product = useProduct(productId);

  const name = product.data?.upcDescription ?? t('products.fallbackName', { id: productId });
  const header = (
    <PageHeader
      crumbs={[
        { label: t('products.title'), href: AppRoute.Products },
        { label: name, href: appPath.product(productId) },
        { label: t('productForm.edit') },
      ]}
      title={t('productForm.editTitle')}
      lede={t('productForm.lede')}
    />
  );

  if (!can(Permission.ProductsUpdate)) {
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
    return isApiError(product.error, HttpStatus.NotFound) ? (
      <EmptyState
        title={t('productDetail.notFoundTitle')}
        action={
          <ButtonLink href={AppRoute.Products} variant="secondary" size="sm">
            {t('productDetail.backToList')}
          </ButtonLink>
        }
      />
    ) : (
      <ErrorState
        error={product.error}
        title={t('productDetail.loadFailed')}
        onRetry={product.reload}
      />
    );
  }

  return (
    <>
      {header}
      <div className="animate-reveal">
        <ProductForm
          product={product.data}
          cancelHref={appPath.product(productId)}
          onSubmit={async (input) => {
            await products.updateProduct(productId, input);
            notify(t('productForm.saved'));
            router.push(appPath.product(productId));
          }}
        />
      </div>
    </>
  );
}
