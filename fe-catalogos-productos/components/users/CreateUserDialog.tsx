'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/atoms/Button';
import { Input, Select } from '@/components/ui/atoms/Input';
import { Alert } from '@/components/ui/molecules/Alert';
import { Field, describedBy } from '@/components/ui/molecules/Field';
import { Dialog } from '@/components/ui/organisms/Dialog';
import type { Role } from '@/core/roles/domain/role';
import type { CreatedUser } from '@/core/users/domain/managed-user';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useServices } from '@/lib/services/ServicesProvider';
import { placeFieldErrors } from '@/lib/validation/field-errors';
import { USER_FIELDS, createUserFormSchema } from '@/lib/validation/user.schema';
import type { CreateUserFormValues } from '@/lib/validation/user.schema';

interface Props {
  roles: Role[];
  onClose: () => void;
  onCreated: (created: CreatedUser) => void;
}

/** Alta de usuario: correo y rol. La API genera la contraseña temporal (409 si el correo existe). */
export function CreateUserDialog({ roles, onClose, onCreated }: Props) {
  const t = useTranslations();
  const { users } = useServices();
  const describeError = useDescribeError();
  const formId = useId();
  const [apiError, setApiError] = useState<ErrorDescription | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { username: '', role: '' },
  });

  const submit = handleSubmit(async ({ username, role }) => {
    setApiError(null);
    try {
      onCreated(await users.createUser(username, role));
    } catch (error) {
      if (!placeFieldErrors(error, USER_FIELDS, setError)) setApiError(describeError(error));
    }
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('users.createTitle')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} disabled={isSubmitting}>
            {isSubmitting ? t('users.creating') : t('users.create')}
          </Button>
        </>
      }
    >
      <p className="text-[15px] text-ink-2">{t('users.createBody')}</p>
      {apiError && (
        <Alert tone="danger" title={t('users.createFailed')} requestId={apiError.requestId}>
          {apiError.message}
        </Alert>
      )}
      <form id={formId} noValidate onSubmit={submit} className="grid gap-4">
        <Field id="new-username" label={t('users.email')} error={errors.username?.message}>
          <Input
            id="new-username"
            type="email"
            autoComplete="off"
            autoFocus
            placeholder={t('users.emailPlaceholder')}
            aria-invalid={errors.username ? true : undefined}
            aria-describedby={describedBy('new-username', errors.username?.message)}
            {...register('username')}
          />
        </Field>
        <Field id="new-role" label={t('users.role')} error={errors.role?.message}>
          <Select
            id="new-role"
            aria-invalid={errors.role ? true : undefined}
            aria-describedby={describedBy('new-role', errors.role?.message)}
            {...register('role')}
          >
            <option value="">{t('users.rolePlaceholder')}</option>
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
