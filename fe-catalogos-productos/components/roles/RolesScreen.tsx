'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Permission } from '@/common/enums';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Button } from '@/components/ui/atoms/Button';
import { PermissionChip } from '@/components/ui/atoms/Chips';
import { Icon } from '@/components/ui/atoms/Icon';
import { Alert } from '@/components/ui/molecules/Alert';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { ErrorState } from '@/components/ui/molecules/States';
import { ActionMenu } from '@/components/ui/organisms/ActionMenu';
import type { ActionItem } from '@/components/ui/organisms/ActionMenu';
import { ConfirmDialog } from '@/components/ui/organisms/Dialog';
import { useToast } from '@/components/ui/organisms/ToastProvider';
import { canDeleteRole, canEditRole } from '@/core/roles/domain/role';
import type { Role } from '@/core/roles/domain/role';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { usePermissions, useRoles } from '@/hooks/useRoles';
import { useServices } from '@/lib/services/ServicesProvider';
import { useSession } from '@/lib/session/SessionProvider';
import { RoleFormDialog } from './RoleFormDialog';

type Pending = { kind: 'create' } | { kind: 'edit'; role: Role } | { kind: 'delete'; role: Role };

/**
 * Roles y sus permisos (RBAC en base, ADR-018 de la API). Los del sistema se ven pero no se
 * editan; un rol propio se elimina solo si nadie lo tiene asignado.
 */
export function RolesScreen() {
  const t = useTranslations('roles');
  const { can } = useSession();
  const notify = useToast();
  const roles = useRoles();
  const permissions = usePermissions();
  const [pending, setPending] = useState<Pending | null>(null);
  const canManage = can(Permission.RolesManage);
  const close = () => setPending(null);

  function actionsFor(role: Role): ActionItem[] {
    if (!canManage) return [];
    const items: ActionItem[] = [];
    if (canEditRole(role)) {
      items.push({
        label: t('editItem', { name: role.name }),
        icon: 'pencil',
        onSelect: () => setPending({ kind: 'edit', role }),
      });
    }
    if (canDeleteRole(role)) {
      items.push({
        label: t('deleteItem', { name: role.name }),
        icon: 'trash',
        destructive: true,
        onSelect: () => setPending({ kind: 'delete', role }),
      });
    }
    return items;
  }

  const error = roles.error ?? (canManage ? permissions.error : undefined);

  return (
    <>
      <PageHeader
        title={t('title')}
        lede={t('lede')}
        actions={
          canManage && (
            <Button onClick={() => setPending({ kind: 'create' })} disabled={!permissions.data}>
              <Icon name="plus" />
              {t('new')}
            </Button>
          )
        }
      />
      {error ? (
        <ErrorState
          error={error}
          title={t('loadFailed')}
          onRetry={() => {
            roles.reload();
            permissions.reload();
          }}
        />
      ) : (
        <ul className="grid gap-3">
          {roles.data
            ? roles.data.map((role) => (
                <RoleRow key={role.code} role={role} actions={actionsFor(role)} />
              ))
            : [1, 2].map((i) => (
                <li
                  key={i}
                  className="grid gap-3 rounded-panel border border-line bg-surface p-5"
                  aria-hidden="true"
                >
                  <Skeleton className="w-1/3" />
                  <Skeleton className="w-2/3" />
                </li>
              ))}
        </ul>
      )}

      {(pending?.kind === 'create' || pending?.kind === 'edit') && permissions.data && (
        <RoleFormDialog
          role={pending.kind === 'edit' ? pending.role : undefined}
          permissions={permissions.data}
          onClose={close}
          onSaved={() => {
            notify(pending.kind === 'edit' ? t('saved') : t('created'));
            close();
            roles.reload();
          }}
        />
      )}
      {pending?.kind === 'delete' && (
        <DeleteRoleDialog
          role={pending.role}
          onClose={close}
          onDeleted={() => {
            notify(t('deleted'));
            close();
            roles.reload();
          }}
        />
      )}
    </>
  );
}

function RoleRow({ role, actions }: { role: Role; actions: ActionItem[] }) {
  const t = useTranslations('roles');
  const hint = role.system ? t('systemLocked') : role.userCount > 0 ? t('inUse') : undefined;
  return (
    <li className="animate-reveal rounded-panel border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-[17px] font-bold">
            {role.name}
            {role.system && (
              <span
                className="inline-flex h-6 items-center gap-1 rounded-full bg-surface-2 px-2 text-[12.5px] font-[650] text-ink-2"
                title={t('systemLocked')}
              >
                <Icon name="lock" className="size-3.5" />
                {t('system')}
              </span>
            )}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-muted">
            <code>{role.code}</code>
            <span aria-hidden="true"> · </span>
            {t('userCount', { count: role.userCount })}
            <span aria-hidden="true"> · </span>
            {t('permissionCount', { count: role.permissions.length })}
          </p>
        </div>
        <ActionMenu name={role.name} items={actions} />
      </div>
      <ul className="mt-3 flex flex-wrap gap-1" aria-label={t('permissions')}>
        {role.permissions.map((p) => (
          <li key={p}>
            <PermissionChip permission={p} />
          </li>
        ))}
      </ul>
      {hint && actions.length === 0 && <p className="mt-2.5 text-[13px] text-muted">{hint}</p>}
    </li>
  );
}

function DeleteRoleDialog({
  role,
  onClose,
  onDeleted,
}: {
  role: Role;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const t = useTranslations('roles');
  const { roles } = useServices();
  const describeError = useDescribeError();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorDescription | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await roles.deleteRole(role.code);
      onDeleted();
    } catch (e) {
      setError(describeError(e));
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open
      title={t('deleteTitle', { name: role.name })}
      confirmLabel={t('deleteConfirm')}
      busy={busy}
      onConfirm={confirm}
      onCancel={onClose}
    >
      <p className="text-[15px] text-ink-2">{t('deleteBody')}</p>
      {error && (
        <Alert tone="danger" title={t('deleteFailed')} requestId={error.requestId}>
          {error.message}
        </Alert>
      )}
    </ConfirmDialog>
  );
}
