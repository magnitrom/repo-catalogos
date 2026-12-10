'use client';

import { useTranslations } from 'next-intl';
import { formatUtc } from '@/common/utils';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { RoleBadge } from '@/components/ui/atoms/Chips';
import { SortableTh, Th } from '@/components/ui/molecules/DataTable';
import { ActionMenu } from '@/components/ui/organisms/ActionMenu';
import type { ActionItem } from '@/components/ui/organisms/ActionMenu';
import type { SortState } from '@/core/shared/domain/table-query';
import { USER_SORT_KEYS } from '@/core/users/domain/managed-user';
import type { ManagedUser, UserSortKey } from '@/core/users/domain/managed-user';

/** Texto de cada columna ordenable en `users.columns`. */
export const USER_COLUMN_LABEL = {
  username: 'user',
  role: 'role',
  status: 'status',
  added: 'added',
} as const satisfies Record<UserSortKey, string>;

interface UsersListProps {
  /** `null` mientras carga. */
  users: ManagedUser[] | null;
  /** Nombre del rol según `GET /roles`; sin él, el badge resuelve los del sistema. */
  roleName: (code: string) => string | undefined;
  /** Acciones de cada fila; vacío para la cuenta de la sesión. */
  actionsFor: (user: ManagedUser) => ActionItem[];
  isSelf: (user: ManagedUser) => boolean;
  sort: SortState<UserSortKey> | null;
  onSort: (key: UserSortKey) => void;
}

/** Tabla desde `md`; debajo, una tarjeta por persona para que las acciones no queden fuera. */
export function UsersList({ users, roleName, actionsFor, isSelf, sort, onSort }: UsersListProps) {
  const t = useTranslations();

  const actions = (u: ManagedUser) =>
    isSelf(u) ? (
      <span className="text-[13px] font-semibold text-muted" title={t('users.selfHint')}>
        {t('common.you')}
      </span>
    ) : (
      <ActionMenu name={u.username} items={actionsFor(u)} />
    );

  return (
    <div className="rounded-panel border border-line bg-surface">
      <table className="hidden w-full border-collapse text-sm md:table">
        <thead>
          <tr className="bg-surface-2 text-left text-[13px] text-muted">
            {USER_SORT_KEYS.map((key, i) => (
              <SortableTh
                key={key}
                label={t(`users.columns.${USER_COLUMN_LABEL[key]}`)}
                sortKey={key}
                sort={sort}
                onSort={onSort}
                className={i === 0 ? 'rounded-tl-panel' : undefined}
              />
            ))}
            <Th className="rounded-tr-panel text-right">
              <span className="sr-only">{t('common.actions')}</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {users === null
            ? [1, 2, 3].map((i) => (
                <tr key={i} className="border-t border-line">
                  <td className="px-3.5 py-4" colSpan={5}>
                    <Skeleton className="w-2/3" />
                  </td>
                </tr>
              ))
            : users.map((u) => (
                <tr
                  key={u.id}
                  className="animate-reveal border-t border-line align-middle transition-colors duration-150 hover:bg-surface-2"
                >
                  <td className="px-3.5 py-2.5 font-semibold break-all">{u.username}</td>
                  <td className="px-3.5 py-2.5">
                    <RoleBadge role={u.role} name={roleName(u.role)} />
                  </td>
                  <td className="px-3.5 py-2.5">
                    <UserStatus user={u} />
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap text-ink-2 tabular-nums">
                    {formatUtc(u.createdAt)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right">{actions(u)}</td>
                </tr>
              ))}
        </tbody>
      </table>

      <ul aria-label={t('users.listLabel')} className="divide-y divide-line md:hidden">
        {users === null
          ? [1, 2, 3].map((i) => (
              <li key={i} className="grid gap-2 p-4">
                <Skeleton className="w-1/2" />
                <Skeleton className="w-3/4" />
              </li>
            ))
          : users.map((u) => (
              <li key={u.id} className="grid animate-reveal gap-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="pt-2 font-semibold break-all">{u.username}</span>
                  {actions(u)}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <RoleBadge role={u.role} name={roleName(u.role)} />
                  <UserStatus user={u} />
                </div>
                <p className="text-[13px] text-muted tabular-nums">
                  {t('users.addedOn', { date: formatUtc(u.createdAt) })}
                </p>
              </li>
            ))}
      </ul>
    </div>
  );
}

/** Estado de la cuenta y, si aplica, la marca de contraseña temporal pendiente de cambio. */
function UserStatus({ user }: { user: ManagedUser }) {
  const t = useTranslations('users');
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold">
        <span
          aria-hidden="true"
          className={
            user.active ? 'size-2 rounded-full bg-success' : 'size-2 rounded-full bg-line-strong'
          }
        />
        <span className={user.active ? 'text-ink' : 'text-muted'}>
          {user.active ? t('active') : t('inactive')}
        </span>
      </span>
      {user.mustChangePassword && (
        <span className="inline-flex h-6 items-center rounded-tag border border-warn-line bg-warn-soft px-2 text-[12.5px] font-semibold text-warn-ink">
          {t('temporaryPassword')}
        </span>
      )}
    </span>
  );
}
