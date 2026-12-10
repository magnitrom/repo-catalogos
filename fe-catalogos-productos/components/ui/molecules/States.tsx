import type { ReactNode } from 'react';
import { describeError } from '@/lib/api/errors';
import { ApiRequestError } from '@/lib/api/errors';
import { Button } from '../atoms/Button';
import { Icon } from '../atoms/Icon';
import { Alert } from './Alert';

/** Pantalla vacía como invitación a actuar, no como mensaje de ánimo. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="grid min-h-56 place-items-center rounded-panel border border-line bg-surface p-6 text-center">
      <div>
        <Icon name="box" className="mx-auto size-9 text-muted" />
        <p className="mt-2.5 text-[17px] font-bold">{title}</p>
        {children && <p className="mt-1 text-sm text-muted">{children}</p>}
        {action && <div className="mt-3.5">{action}</div>}
      </div>
    </div>
  );
}

/**
 * Error de carga con su mensaje, el código de seguimiento y «Reintentar». Un 403 se muestra como
 * aviso de permiso, porque reintentar no lo arregla.
 */
export function ErrorState({
  error,
  title,
  onRetry,
}: {
  error: unknown;
  title: string;
  onRetry?: () => void;
}) {
  if (error instanceof ApiRequestError && error.status === 403) {
    return (
      <Alert tone="info" title="No tienes permiso para ver esta sección.">
        Si necesitas acceso, pídeselo a un administrador.
      </Alert>
    );
  }
  const { message, requestId } = describeError(error);
  return (
    <div className="grid gap-3.5 rounded-panel border border-line bg-surface p-5">
      <Alert tone="danger" title={title} requestId={requestId}>
        {message}
      </Alert>
      {onRetry && (
        <div>
          <Button variant="secondary" onClick={onRetry}>
            <Icon name="refresh" />
            Reintentar
          </Button>
        </div>
      )}
    </div>
  );
}
