'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/atoms/Button';
import { Select } from '@/components/ui/atoms/Input';
import { Alert } from '@/components/ui/molecules/Alert';
import { Field, describedBy } from '@/components/ui/molecules/Field';
import { Dialog } from '@/components/ui/organisms/Dialog';
import type { Role } from '@/core/roles/domain/role';
import type { ManagedUser } from '@/core/users/domain/managed-user';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useServices } from '@/lib/services/ServicesProvider';
import { changeRoleFormSchema } from '@/lib/validation/user.schema';
import type { ChangeRoleFormValues } from '@/lib/validation/user.schema';

interface Props {
  user: ManagedUser;
  roles: Role[];
  onClose: () => void;
  onChanged: () => void;
}

/** Cambio de rol. La API rechaza dejar el sistema sin administradores (409). */
export function ChangeRoleDialog({ user, roles, onClose, onChanged }: Props) {
  const t = useTranslations();
  const { users } = useServices();
  const describeError = useDescribeError();
  const formId = useId();
  const [apiError, setApiError] = useState<ErrorDescription | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ChangeRoleFormValues>({
    resolver: zodResolver(changeRoleFormSchema),
    defaultValues: { role: user.role },
  });

  const submit = handleSubmit(async ({ role }) => {
    setApiError(null);
    try {
      await users.changeRole(user.username, role);
      onChanged();
    } catch (error) {
      setApiError(describeError(error));
    }
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('users.changeRoleTitle', { username: user.username })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} disabled={isSubmitting || !isDirty}>
            {isSubmitting ? t('common.saving') : t('common.save')}
          </Button>
        </>
      }
    >
      <p className="text-[15px] text-ink-2">{t('users.changeRoleBody')}</p>
      {apiError && (
        <Alert tone="danger" title={t('users.changeRoleFailed')} requestId={apiError.requestId}>
          {apiError.message}
        </Alert>
      )}
      <form id={formId} noValidate onSubmit={submit}>
        <Field id="change-role" label={t('users.role')} error={errors.role?.message}>
          <Select
            id="change-role"
            autoFocus
            aria-invalid={errors.role ? true : undefined}
            aria-describedby={describedBy('change-role', errors.role?.message)}
            {...register('role')}
          >
            {roles.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name}
              </option>
            ))}
          </Select>
        </Field>
      </form>
    </Dialog>
  );
}
