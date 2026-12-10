'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppRoute, DEFAULT_PRIVATE_ROUTE, appPath } from '@/common/constants';
import { isApiError } from '@/core/shared/domain/api-error';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { Alert } from '@/components/ui/molecules/Alert';
import { Field, describedBy } from '@/components/ui/molecules/Field';
import { PasswordInput } from '@/components/ui/molecules/PasswordInput';
import { useToast } from '@/components/ui/organisms/ToastProvider';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useSession } from '@/lib/session/SessionProvider';
import {
  CHANGE_PASSWORD_FIELDS,
  changePasswordFormSchema,
} from '@/lib/validation/change-password.schema';
import type { ChangePasswordFormValues } from '@/lib/validation/change-password.schema';

const CARD =
  'grid gap-[18px] rounded-panel border border-line border-t-[6px] border-t-signal bg-surface p-5 sm:p-7';

/**
 * Cambio de contraseña (diseño HU-03 de la API, 5.6). Obligatorio tras entrar con una contraseña
 * temporal: mientras tanto la API rechaza todo lo demás. También se llega desde el menú de la
 * cuenta. Al guardar, la API cierra las demás sesiones abiertas.
 */
export function ChangePasswordForm() {
  const t = useTranslations('changePassword');
  const { status, user, changePassword, logout } = useSession();
  const describeError = useDescribeError();
  const notify = useToast();
  const router = useRouter();
  const [apiError, setApiError] = useState<ErrorDescription | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (status === 'anonymous') router.replace(appPath.login(AppRoute.ChangePassword));
  }, [status, router]);

  if (status !== 'authenticated' || !user) return <div className={`${CARD} h-[460px]`} />;
  const forced = user.mustChangePassword;

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setApiError(null);
    try {
      await changePassword({ currentPassword, newPassword });
      notify(t('done'));
      router.replace(DEFAULT_PRIVATE_ROUTE);
    } catch (error) {
      // Un 400 con `details` se ubica bajo su campo; lo demás va arriba con su código.
      const located = isApiError(error)
        ? CHANGE_PASSWORD_FIELDS.filter((field) => {
            const message = error.fieldError(field);
            if (message) setError(field, { message });
            return Boolean(message);
          })
        : [];
      if (located.length === 0) setApiError(describeError(error));
    }
  });

  async function onLogout() {
    await logout();
    router.replace(AppRoute.Login);
  }

  return (
    <form noValidate onSubmit={onSubmit} className={CARD}>
      <div>
        <h1 className="text-[22px] leading-7 font-[750] [font-stretch:110%]">{t('title')}</h1>
        <p className="mt-1.5 text-sm text-muted">{forced ? t('forcedLede') : t('lede')}</p>
      </div>
      {apiError && (
        <Alert tone="danger" title={t('failed')} requestId={apiError.requestId}>
          {apiError.message}
        </Alert>
      )}
      <Field
        id="currentPassword"
        label={forced ? t('currentTemporary') : t('current')}
        error={errors.currentPassword?.message}
      >
        <PasswordInput
          id="currentPassword"
          autoComplete="current-password"
          autoFocus
          aria-invalid={errors.currentPassword ? true : undefined}
          aria-describedby={describedBy('currentPassword', errors.currentPassword?.message)}
          {...register('currentPassword')}
        />
      </Field>
      <Field
        id="newPassword"
        label={t('new')}
        help={t('policy')}
        error={errors.newPassword?.message}
      >
        <PasswordInput
          id="newPassword"
          autoComplete="new-password"
          aria-invalid={errors.newPassword ? true : undefined}
          aria-describedby={describedBy('newPassword', errors.newPassword?.message, t('policy'))}
          {...register('newPassword')}
        />
      </Field>
      <Field id="confirmPassword" label={t('confirm')} error={errors.confirmPassword?.message}>
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          aria-invalid={errors.confirmPassword ? true : undefined}
          aria-describedby={describedBy('confirmPassword', errors.confirmPassword?.message)}
          {...register('confirmPassword')}
        />
      </Field>
      <div className="grid gap-2.5">
        <Button type="submit" block disabled={isSubmitting}>
          {isSubmitting ? t('saving') : t('submit')}
        </Button>
        {forced ? (
          <Button variant="ghost" block onClick={onLogout} disabled={isSubmitting}>
            {t('logout')}
          </Button>
        ) : (
          <ButtonLink href={DEFAULT_PRIVATE_ROUTE} variant="secondary" block>
            {t('back')}
          </ButtonLink>
        )}
      </div>
    </form>
  );
}
