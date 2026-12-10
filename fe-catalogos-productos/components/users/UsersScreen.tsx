'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/atoms/Button';
import { PermissionChip, RoleBadge } from '@/components/ui/atoms/Chips';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import { Alert } from '@/components/ui/molecules/Alert';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { ErrorState } from '@/components/ui/molecules/States';
import { Dialog } from '@/components/ui/organisms/Dialog';
import { useUsers } from '@/hooks/useUsers';
import * as api from '@/lib/api/client';
import { describeError } from '@/lib/api/errors';
import type { TempPassword, UserSummary } from '@/lib/contracts/types';
import { formatUtc } from '@/lib/format/date';
import { useSession } from '@/lib/session/SessionProvider';

/**
 * Usuarios con acceso (ADR-018). Solo lectura más «Restablecer contraseña»: se confirma, la API
 * genera la contraseña temporal y se muestra una sola vez; el Front no la guarda.
 */
export function UsersScreen() {
  const { can } = useSession();
  const users = useUsers();
  const [target, setTarget] = useState<UserSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);
  const [temp, setTemp] = useState<TempPassword | null>(null);
  const canReset = can('users:reset-password');

  async function reset() {
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.resetPassword(target.username);
      setTarget(null);
      setTemp(result);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  }

  if (!can('users:read')) {
    return (
      <>
        <PageHeader title="Usuarios" />
        <Alert tone="info" title="No tienes permiso para ver esta sección.">
          Si necesitas acceso, pídeselo a un administrador.
        </Alert>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Usuarios"
        lede="Personas con acceso al catálogo. Si alguien no puede entrar, restablece su contraseña: la nueva se muestra una sola vez."
      />
      {users.status === 'error' ? (
        <ErrorState
          error={users.error}
          title="No se pudo cargar la lista de usuarios."
          onRetry={users.reload}
        />
      ) : (
        <UsersList
          users={users.status === 'success' ? users.data : null}
          canReset={canReset}
          onReset={setTarget}
        />
      )}

      <Dialog
        open={target !== null}
        onClose={() => {
          setTarget(null);
          setError(null);
        }}
        title="¿Restablecer la contraseña?"
        footer={
          <>
            <Button variant="secondary" autoFocus disabled={busy} onClick={() => setTarget(null)}>
              Cancelar
            </Button>
            <Button disabled={busy} onClick={reset}>
              {busy ? 'Restableciendo…' : 'Restablecer contraseña'}
            </Button>
          </>
        }
      >
        <p className="text-[15px] text-ink-2">
          Se genera una contraseña temporal para <b>{target?.username}</b> y se cierran sus sesiones
          abiertas.
        </p>
        {error && (
          <Alert tone="danger" title="No se pudo restablecer." requestId={error.requestId}>
            {error.message}
          </Alert>
        )}
      </Dialog>

      <TempPasswordDialog temp={temp} onClose={() => setTemp(null)} />
    </>
  );
}

interface UsersListProps {
  /** `null` mientras carga. */
  users: UserSummary[] | null;
  canReset: boolean;
  onReset: (user: UserSummary) => void;
}

/** Tabla desde `md`; debajo, una tarjeta por persona para que la acción no quede fuera de vista. */
function UsersList({ users, canReset, onReset }: UsersListProps) {
  const resetButton = (u: UserSummary) =>
    canReset && (
      <Button variant="secondary" size="sm" onClick={() => onReset(u)}>
        <Icon name="key" />
        Restablecer contraseña
      </Button>
    );

  return (
    <div className="rounded-panel border border-line bg-surface">
      <table className="hidden w-full border-collapse text-sm md:table">
        <thead>
          <tr className="bg-surface-2 text-left text-[13px] text-muted">
            <th scope="col" className="rounded-tl-panel px-3.5 py-2.5 font-[650]">
              Usuario
            </th>
            <th scope="col" className="px-3.5 py-2.5 font-[650]">
              Rol
            </th>
            <th scope="col" className="px-3.5 py-2.5 font-[650]">
              Permisos
            </th>
            <th scope="col" className="px-3.5 py-2.5 font-[650] whitespace-nowrap">
              Alta (UTC)
            </th>
            <th scope="col" className="rounded-tr-panel px-3.5 py-2.5">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {users === null
            ? [1, 2].map((i) => (
                <tr key={i} className="border-t border-line">
                  <td className="px-3.5 py-4" colSpan={5}>
                    <Skeleton className="w-2/3" />
                  </td>
                </tr>
              ))
            : users.map((u) => (
                <tr key={u.id} className="border-t border-line align-middle">
                  <td className="px-3.5 py-3 font-semibold">{u.username}</td>
                  <td className="px-3.5 py-3">
                    <RoleBadge role={u.role} />
                  </td>
                  <td className="px-3.5 py-3">
                    <PermissionList user={u} />
                  </td>
                  <td className="px-3.5 py-3 whitespace-nowrap text-ink-2 tabular-nums">
                    {formatUtc(u.createdAt)}
                  </td>
                  <td className="px-3.5 py-3 text-right">{resetButton(u)}</td>
                </tr>
              ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line md:hidden">
        {users === null
          ? [1, 2].map((i) => (
              <li key={i} className="grid gap-2 p-4">
                <Skeleton className="w-1/2" />
                <Skeleton className="w-3/4" />
              </li>
            ))
          : users.map((u) => (
              <li key={u.id} className="grid gap-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold break-all">{u.username}</span>
                  <RoleBadge role={u.role} />
                </div>
                <PermissionList user={u} />
                <p className="text-[13px] text-muted tabular-nums">
                  Alta {formatUtc(u.createdAt)} UTC
                </p>
                {canReset && <div>{resetButton(u)}</div>}
              </li>
            ))}
      </ul>
    </div>
  );
}

function PermissionList({ user }: { user: UserSummary }) {
  return (
    <ul className="flex flex-wrap gap-1" aria-label={`Permisos de ${user.username}`}>
      {user.permissions.map((p) => (
        <li key={p}>
          <PermissionChip permission={p} />
        </li>
      ))}
    </ul>
  );
}

function TempPasswordDialog({ temp, onClose }: { temp: TempPassword | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!temp) return;
    await navigator.clipboard.writeText(temp.temporaryPassword);
    setCopied(true);
  }

  return (
    <Dialog
      open={temp !== null}
      onClose={() => {
        setCopied(false);
        onClose();
      }}
      title="Contraseña temporal"
      footer={
        <Button
          onClick={() => {
            setCopied(false);
            onClose();
          }}
        >
          Listo
        </Button>
      }
    >
      <p className="text-[15px] text-ink-2">
        Para <b>{temp?.username}</b>. Entrégala por un canal seguro.
      </p>
      <div className="flex items-center justify-between gap-3 rounded-control border border-line-strong py-2.5 pr-2.5 pl-4">
        <code className="text-xl font-[650] tracking-[0.06em] tabular-nums [font-variant-numeric:tabular-nums_slashed-zero]">
          {temp?.temporaryPassword}
        </code>
        <Button variant="secondary" size="sm" autoFocus onClick={copy}>
          <Icon name={copied ? 'check' : 'copy'} />
          {copied ? 'Copiada' : 'Copiar'}
        </Button>
      </div>
      <Alert tone="warn">
        Cópiala ahora: no se vuelve a mostrar. Las sesiones abiertas de esta persona se cerraron.
      </Alert>
    </Dialog>
  );
}
