'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Permission } from '@/common/enums';
import { Button } from '@/components/ui/atoms/Button';
import { Icon } from '@/components/ui/atoms/Icon';
import { Alert } from '@/components/ui/molecules/Alert';
import { Pagination, SortPicker } from '@/components/ui/molecules/DataTable';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { SearchField } from '@/components/ui/molecules/SearchField';
import { EmptyState, ErrorState } from '@/components/ui/molecules/States';
import type { ActionItem } from '@/components/ui/organisms/ActionMenu';
import { ConfirmDialog } from '@/components/ui/organisms/Dialog';
import { useToast } from '@/components/ui/organisms/ToastProvider';
import { USER_SORT_KEYS, isSelf } from '@/core/users/domain/managed-user';
import type { ManagedUser, TemporaryPassword } from '@/core/users/domain/managed-user';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useRoles } from '@/hooks/useRoles';
import { useTableQuery } from '@/hooks/useTableQuery';
import { useUsersPage } from '@/hooks/useUsers';
import { useServices } from '@/lib/services/ServicesProvider';
import { useSession } from '@/lib/session/SessionProvider';
import { ChangeRoleDialog } from './ChangeRoleDialog';
import { CreateUserDialog } from './CreateUserDialog';
import { TempPasswordDialog } from './TempPasswordDialog';
import { USER_COLUMN_LABEL, UsersList } from './UsersList';

type Pending =
  | { kind: 'create' }
  | { kind: 'role'; user: ManagedUser }
  | { kind: 'status'; user: ManagedUser }
  | { kind: 'reset'; user: ManagedUser }
  | { kind: 'temp'; temp: TemporaryPassword };

/**
 * Administración de usuarios (diseño HU-03 de la API). Alta con contraseña temporal, cambio de
 * rol, desactivar o reactivar y restablecer contraseña. La cuenta de la sesión no tiene acciones:
 * la API las rechaza sobre uno mismo.
 */
export function UsersScreen() {
  const t = useTranslations('users');
  const { can, user: sessionUser } = useSession();
  const table = useTableQuery(USER_SORT_KEYS);
  const users = useUsersPage(table.query);
  const roles = useRoles();
  const [pending, setPending] = useState<Pending | null>(null);

  const canManage = can(Permission.UsersManage);
  const canReset = can(Permission.UsersResetPassword);
  const roleList = roles.data ?? [];
  const roleName = (code: string) => roleList.find((r) => r.code === code)?.name;
  const close = () => setPending(null);

  function actionsFor(u: ManagedUser): ActionItem[] {
    const items: ActionItem[] = [];
    if (canManage) {
      items.push({
        label: t('changeRole'),
        icon: 'shield',
        onSelect: () => setPending({ kind: 'role', user: u }),
      });
    }
    if (canReset && u.active) {
      items.push({
        label: t('resetPassword'),
        icon: 'key',
        onSelect: () => setPending({ kind: 'reset', user: u }),
      });
    }
    if (canManage) {
      items.push(
        u.active
          ? {
              label: t('deactivate'),
              icon: 'lock',
              destructive: true,
              onSelect: () => setPending({ kind: 'status', user: u }),
            }
          : {
              label: t('reactivate'),
              icon: 'refresh',
              onSelect: () => setPending({ kind: 'status', user: u }),
            },
      );
    }
    return items;
  }

  return (
    <>
      <PageHeader
        title={t('title')}
        lede={t('lede')}
        actions={
          canManage && (
            <Button onClick={() => setPending({ kind: 'create' })} disabled={!roles.data}>
              <Icon name="userPlus" />
              {t('new')}
            </Button>
          )
        }
      />
      <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <SearchField
          value={table.query.search}
          onChange={table.setSearch}
          label={t('searchLabel')}
          placeholder={t('searchPlaceholder')}
          className="w-full sm:w-80"
        />
        {users.data && (
          <p className="text-sm text-muted tabular-nums" aria-live="polite">
            {users.query.search
              ? t('countFiltered', { total: users.data.total, query: users.query.search })
              : t('count', { total: users.data.total })}
          </p>
        )}
        <SortPicker
          options={USER_SORT_KEYS.map((key) => ({
            key,
            label: t(`columns.${USER_COLUMN_LABEL[key]}`),
          }))}
          sort={table.query.sort}
          onChange={table.setSort}
          className="sm:ml-auto md:hidden"
        />
      </div>
      {users.status === 'error' ? (
        <ErrorState error={users.error} title={t('loadFailed')} onRetry={users.reload} />
      ) : users.data?.total === 0 ? (
        <EmptyState title={t('noMatchTitle', { query: users.query.search })}>
          {t('noMatchBody')}
        </EmptyState>
      ) : (
        <>
          <UsersList
            users={users.data?.items ?? null}
            roleName={roleName}
            actionsFor={actionsFor}
            isSelf={(u) => isSelf(u, sessionUser?.username)}
            sort={table.query.sort}
            onSort={table.toggleSort}
          />
          {users.data && (
            <Pagination page={users.data} onPage={table.setPage} onPageSize={table.setPageSize} />
          )}
        </>
      )}

      {pending?.kind === 'create' && (
        <CreateUserDialog
          roles={roleList}
          onClose={close}
          onCreated={(created) => {
            users.reload();
            roles.reload();
            setPending({
              kind: 'temp',
              temp: {
                username: created.user.username,
                temporaryPassword: created.temporaryPassword,
              },
            });
          }}
        />
      )}
      {pending?.kind === 'role' && (
        <ChangeRoleDialog
          user={pending.user}
          roles={roleList}
          onClose={close}
          onChanged={() => {
            close();
            users.reload();
            roles.reload();
          }}
        />
      )}
      {pending?.kind === 'status' && (
        <StatusDialog
          user={pending.user}
          onClose={close}
          onDone={() => {
            close();
            users.reload();
          }}
        />
      )}
      {pending?.kind === 'reset' && (
        <ResetDialog
          user={pending.user}
          onClose={close}
          onDone={(temp) => {
            users.reload();
            setPending({ kind: 'temp', temp });
          }}
        />
      )}
      {pending?.kind === 'temp' && <TempPasswordDialog temp={pending.temp} onClose={close} />}
    </>
  );
}

/** Desactivar (cierra sus sesiones) o reactivar una cuenta. */
function StatusDialog({
  user,
  onClose,
  onDone,
}: {
  user: ManagedUser;
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const { users } = useServices();
  const notify = useToast();
  const describeError = useDescribeError();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const deactivating = user.active;

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await users.setActive(user.username, !deactivating);
      notify(deactivating ? t('users.deactivated') : t('users.reactivated'));
      onDone();
    } catch (e) {
      setError(describeError(e));
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open
      title={
        deactivating
          ? t('users.deactivateTitle', { username: user.username })
          : t('users.reactivateTitle', { username: user.username })
      }
      confirmLabel={deactivating ? t('users.deactivate') : t('users.reactivate')}
      busy={busy}
      busyLabel={t('common.saving')}
      tone={deactivating ? 'danger' : 'primary'}
      onConfirm={confirm}
      onCancel={onClose}
    >
      <p className="text-[15px] text-ink-2">
        {deactivating ? t('users.deactivateBody') : t('users.reactivateBody')}
      </p>
      {error && (
        <Alert tone="danger" title={t('users.statusFailed')} requestId={error.requestId}>
          {error.message}
        </Alert>
      )}
    </ConfirmDialog>
  );
}

/** Restablecer: la API genera una contraseña temporal y cierra las sesiones de esa persona. */
function ResetDialog({
  user,
  onClose,
  onDone,
}: {
  user: ManagedUser;
  onClose: () => void;
  onDone: (temp: TemporaryPassword) => void;
}) {
  const t = useTranslations();
  const { users } = useServices();
  const describeError = useDescribeError();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorDescription | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      onDone(await users.resetPassword(user.username));
    } catch (e) {
      setError(describeError(e));
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open
      title={t('users.resetTitle')}
      confirmLabel={t('users.resetPassword')}
      busy={busy}
      busyLabel={t('users.resetting')}
      tone="primary"
      onConfirm={confirm}
      onCancel={onClose}
    >
      <p className="text-[15px] text-ink-2">
        {t.rich('users.resetBody', {
          username: user.username,
          b: (chunks) => <b className="break-all">{chunks}</b>,
        })}
      </p>
      {error && (
        <Alert tone="danger" title={t('users.resetFailed')} requestId={error.requestId}>
          {error.message}
        </Alert>
      )}
    </ConfirmDialog>
  );
}
