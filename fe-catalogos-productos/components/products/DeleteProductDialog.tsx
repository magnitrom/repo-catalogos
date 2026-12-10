'use client';

import { useState } from 'react';
import { ProductName, UpcCode } from '@/components/ui/atoms/Chips';
import { Alert } from '@/components/ui/molecules/Alert';
import { ConfirmDialog } from '@/components/ui/organisms/Dialog';
import { useToast } from '@/components/ui/organisms/ToastProvider';
import * as api from '@/lib/api/client';
import { describeError } from '@/lib/api/errors';
import type { Product } from '@/lib/contracts/types';

interface Props {
  product: Product | null;
  onClose: () => void;
  onDeleted: (product: Product) => void;
}

/** Confirmación y `DELETE /products/:id` (ADR-010). Nunca por enlace GET. */
export function DeleteProductDialog({ product, onClose, onDeleted }: Props) {
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);

  async function confirm() {
    if (!product) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteProduct(product.id);
      notify('Producto eliminado');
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
      title="¿Eliminar este producto?"
      confirmLabel="Eliminar producto"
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
      <p className="text-[15px] text-ink-2">Se borra de forma definitiva y no se puede deshacer.</p>
      {error && (
        <Alert tone="danger" title="No se pudo eliminar el producto." requestId={error.requestId}>
          {error.message}
        </Alert>
      )}
    </ConfirmDialog>
  );
}
