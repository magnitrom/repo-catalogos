'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Limits } from '@/common/constants';
import { cx } from '@/common/utils';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Alert } from '@/components/ui/molecules/Alert';
import { Field, describedBy } from '@/components/ui/molecules/Field';
import { Dialog } from '@/components/ui/organisms/Dialog';
import { groupByResource, isAdminOnly } from '@/core/roles/domain/role';
import type { PermissionInfo, Role } from '@/core/roles/domain/role';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useServices } from '@/lib/services/ServicesProvider';
import { placeFieldErrors } from '@/lib/validation/field-errors';
import { ROLE_FIELDS, roleFormSchema } from '@/lib/validation/role.schema';
import type { RoleFormValues } from '@/lib/validation/role.schema';

interface Props {
  /** Sin rol: alta. Con rol: edición de nombre y permisos (el código no cambia). */
  role?: Role;
  permissions: PermissionInfo[];
  onClose: () => void;
  onSaved: (role: Role) => void;
}

/**
 * Alta y edición de un rol propio. Los permisos exclusivos del rol admin se muestran
 * deshabilitados: la API los rechaza en cualquier otro rol (400).
 */
export function RoleFormDialog({ role, permissions, onClose, onSaved }: Props) {
  const t = useTranslations();
  const { roles } = useServices();
  const describeError = useDescribeError();
  const formId = useId();
  const editing = role !== undefined;
  const [apiError, setApiError] = useState<ErrorDescription | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: {
      code: role?.code ?? '',
      name: role?.name ?? '',
      permissions: role?.permissions ?? [],
    },
  });

  const submit = handleSubmit(async ({ code, name, permissions: selected }) => {
    setApiError(null);
    try {
      onSaved(
        editing
          ? await roles.updateRole(role.code, name, selected)
          : await roles.createRole(code, name, selected),
      );
    } catch (error) {
      if (!placeFieldErrors(error, ROLE_FIELDS, setError)) setApiError(describeError(error));
    }
  });

  const permissionsError = errors.permissions?.message;

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={editing ? t('roles.editTitle', { name: role.name }) : t('roles.createTitle')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} disabled={isSubmitting}>
            {isSubmitting ? t('common.saving') : editing ? t('common.save') : t('roles.create')}
          </Button>
        </>
      }
    >
      {apiError && (
        <Alert tone="danger" title={t('roles.saveFailed')} requestId={apiError.requestId}>
          {apiError.message}
        </Alert>
      )}
      <form id={formId} noValidate onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="role-code"
            label={t('roles.code')}
            help={editing ? undefined : t('roles.codeHelp')}
            error={errors.code?.message}
          >
            <Input
              id="role-code"
              autoComplete="off"
              autoFocus={!editing}
              readOnly={editing}
              className="read-only:bg-surface-2 read-only:text-muted"
              placeholder={t('roles.codePlaceholder')}
              aria-invalid={errors.code ? true : undefined}
              aria-describedby={describedBy(
                'role-code',
                errors.code?.message,
                editing ? undefined : t('roles.codeHelp'),
              )}
              {...register('code')}
            />
          </Field>
          <Field id="role-name" label={t('roles.name')} error={errors.name?.message}>
            <Input
              id="role-name"
              autoComplete="off"
              autoFocus={editing}
              maxLength={Limits.RoleNameMax}
              placeholder={t('roles.namePlaceholder')}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy('role-name', errors.name?.message)}
              {...register('name')}
            />
          </Field>
        </div>
        <fieldset
          aria-describedby={permissionsError ? 'role-permissions-error' : undefined}
          className="grid gap-3"
        >
          <legend className="mb-1.5 text-sm font-[650]">{t('roles.permissions')}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {groupByResource(permissions).map((group) => (
              <div key={group.resource} className="rounded-control border border-line p-3">
                <p className="mb-1.5 text-[13px] font-[650] text-muted">
                  {t(`roles.resources.${group.resource}`)}
                </p>
                <ul className="grid gap-0.5">
                  {group.items.map((p) => {
                    const locked = isAdminOnly(p.code);
                    return (
                      <li key={p.code}>
                        <label
                          className={cx(
                            'flex min-h-11 items-start gap-2.5 rounded-control px-1.5 py-2',
                            locked
                              ? 'cursor-not-allowed text-muted'
                              : 'cursor-pointer hover:bg-surface-2',
                          )}
                        >
                          <input
                            type="checkbox"
                            value={p.code}
                            disabled={locked}
                            className="mt-0.5 size-[18px] shrink-0 accent-ink"
                            {...register('permissions')}
                          />
                          <span className="grid text-sm leading-5">
                            <span className="font-[650]">{p.code}</span>
                            <span className="text-[13px] text-muted">
                              {locked ? t('roles.adminOnly') : p.description}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          {permissionsError && (
            <p id="role-permissions-error" className="text-[13.5px] font-[550] text-danger">
              {permissionsError}
            </p>
          )}
        </fieldset>
      </form>
    </Dialog>
  );
}
