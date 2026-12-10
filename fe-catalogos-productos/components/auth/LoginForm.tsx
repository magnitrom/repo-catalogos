'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppRoute, safeInternalPath } from '@/common/constants';
import { EXPIRED_FLAG, QueryParam } from '@/common/enums';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Alert } from '@/components/ui/molecules/Alert';
import { Field, describedBy } from '@/components/ui/molecules/Field';
import { PasswordInput } from '@/components/ui/molecules/PasswordInput';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useSession } from '@/lib/session/SessionProvider';
import { loginFormSchema } from '@/lib/validation/login.schema';
import type { LoginFormValues } from '@/lib/validation/login.schema';

/**
 * Inicio de sesión (HU-03). Las credenciales van por POST en el cuerpo (ADR-001); el error de
 * credenciales es el mismo mensaje para usuario y contraseña (ADR-007). Con una contraseña
 * temporal, la siguiente pantalla es el cambio obligatorio.
 */
export function LoginForm() {
  const t = useTranslations('auth');
  const { login, expired: sessionExpired } = useSession();
  const describeError = useDescribeError();
  const router = useRouter();
  const params = useSearchParams();
  const [apiError, setApiError] = useState<ErrorDescription | null>(null);
  const expired = sessionExpired || params.get(QueryParam.Expired) === EXPIRED_FLAG;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setApiError(null);
    try {
      const user = await login(values.username, values.password);
      router.replace(
        user.mustChangePassword
          ? AppRoute.ChangePassword
          : safeInternalPath(params.get(QueryParam.Next)),
      );
    } catch (error) {
      setApiError(describeError(error));
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="grid gap-[18px] rounded-panel border border-line border-t-[6px] border-t-signal bg-surface p-5 sm:p-7"
    >
      <h2 className="text-[22px] leading-7 font-[750] [font-stretch:110%]">{t('loginTitle')}</h2>
      {apiError ? (
        <Alert tone="danger" requestId={apiError.requestId}>
          {apiError.message}
        </Alert>
      ) : (
        expired && <Alert tone="warn">{t('sessionExpired')}</Alert>
      )}
      <Field id="username" label={t('username')} error={errors.username?.message}>
        <Input
          id="username"
          type="email"
          autoComplete="username"
          placeholder={t('usernamePlaceholder')}
          aria-invalid={errors.username ? true : undefined}
          aria-describedby={describedBy('username', errors.username?.message)}
          {...register('username')}
        />
      </Field>
      <Field id="password" label={t('password')} error={errors.password?.message}>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder={t('passwordPlaceholder')}
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={describedBy('password', errors.password?.message)}
          {...register('password')}
        />
      </Field>
      <Button type="submit" block disabled={isSubmitting}>
        {isSubmitting ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
