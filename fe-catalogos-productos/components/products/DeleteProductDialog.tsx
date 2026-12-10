'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ProductName, UpcCode } from '@/components/ui/atoms/Chips';
import { Alert } from '@/components/ui/molecules/Alert';
import { ConfirmDialog } from '@/components/ui/organisms/Dialog';
import { useToast } from '@/components/ui/organisms/ToastProvider';
import type { Product } from '@/core/products/domain/product';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useServices } from '@/lib/services/ServicesProvider';

interface Props {
  product: Product | null;
  onClose: () => void;
  onDeleted: (product: Product) => void;
}

/** Confirmación y `DELETE /products/:id` (ADR-010). Nunca por enlace GET. */
export function DeleteProductDialog({ product, onClose, onDeleted }: Props) {
  const t = useTranslations('deleteProduct');
  const { products } = useServices();
  const describeError = useDescribeError();
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorDescription | null>(null);

  async function confirm() {
    if (!product) return;
    setBusy(true);
    setError(null);
    try {
      await products.deleteProduct(product.id);
      notify(t('done'));
      onDeleted(product);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open={product !== null}
      title={t('title')}
      confirmLabel={t('confirm')}
      busy={busy}
      onConfirm={confirm}
      onCancel={() => {
        setError(null);
        onClose();
      }}
    >
      {product && (
        <div className="rounded-control border border-line bg-surface-2 px-3.5 py-3">
          <p className="font-[650]">
            <ProductName description={product.upcDescription} />
          </p>
          <UpcCode value={product.upcCode} className="text-sm text-muted" />
        </div>
      )}
      <p className="text-[15px] text-ink-2">{t('body')}</p>
      {error && (
        <Alert tone="danger" title={t('failed')} requestId={error.requestId}>
          {error.message}
        </Alert>
      )}
    </ConfirmDialog>
  );
}
