'use client';

import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../atoms/Button';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** `alertdialog` para confirmaciones destructivas. */
  role?: 'dialog' | 'alertdialog';
  children: ReactNode;
  footer: ReactNode;
}

/**
 * Diálogo modal sobre `<dialog>` nativo: atrapa el foco, cierra con Escape y devuelve el foco al
 * control que lo abrió. El primer control con `autoFocus` recibe el foco al abrir.
 */
export function Dialog({ open, onClose, title, role = 'dialog', children, footer }: DialogProps) {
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
      className="m-auto w-[min(440px,calc(100vw-32px))] rounded-dialog bg-surface p-6 text-ink shadow-float backdrop:bg-ink/50"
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
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
}

/** Confirmación destructiva: el foco empieza en «Cancelar» para que Enter no borre por accidente. */
export function ConfirmDialog({
  open,
  title,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      role="alertdialog"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} autoFocus disabled={busy}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Eliminando…' : confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
