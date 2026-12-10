'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { cx } from '@/common/utils';
import { Button } from '../atoms/Button';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** `alertdialog` para confirmaciones destructivas. */
  role?: 'dialog' | 'alertdialog';
  children: ReactNode;
  footer: ReactNode;
  /** `lg` para formularios con varias columnas. */
  size?: 'md' | 'lg';
}

/**
 * Diálogo modal sobre `<dialog>` nativo: atrapa el foco, cierra con Escape y devuelve el foco al
 * control que lo abrió. El primer control con `autoFocus` recibe el foco al abrir.
 */
export function Dialog({
  open,
  onClose,
  title,
  role = 'dialog',
  children,
  footer,
  size = 'md',
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cx(
        'm-auto max-h-[calc(100dvh-32px)] overflow-y-auto rounded-dialog bg-surface p-6 text-ink shadow-float backdrop:bg-ink/50',
        size === 'lg' ? 'w-[min(680px,calc(100vw-32px))]' : 'w-[min(440px,calc(100vw-32px))]',
      )}
    >
      <div className="grid gap-4">
        <h2 id={titleId} className="type-dialog">
          {title}
        </h2>
        {children}
        <div className="mt-1 flex flex-wrap justify-end gap-2.5">{footer}</div>
      </div>
    </dialog>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  confirmLabel: string;
  busy?: boolean;
  /** Texto del botón mientras la acción está en curso; por defecto «Eliminando…». */
  busyLabel?: string;
  /** `danger` para borrar o quitar acceso; `primary` para acciones que se pueden revertir. */
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
}

/** Confirmación: el foco empieza en «Cancelar» para que Enter no confirme por accidente. */
export function ConfirmDialog({
  open,
  title,
  confirmLabel,
  busy,
  busyLabel,
  tone = 'danger',
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const t = useTranslations('common');
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      role="alertdialog"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} autoFocus disabled={busy}>
            {t('cancel')}
          </Button>
          <Button variant={tone} onClick={onConfirm} disabled={busy}>
            {busy ? (busyLabel ?? t('deleting')) : confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
