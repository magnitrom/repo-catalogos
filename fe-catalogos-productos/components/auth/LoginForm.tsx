'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Alert } from '@/components/ui/molecules/Alert';
import { Field, describedBy } from '@/components/ui/molecules/Field';
import { describeError } from '@/lib/api/errors';
import { useSession } from '@/lib/session/SessionProvider';
import { loginFormSchema } from '@/lib/validation/login.schema';
import type { LoginFormValues } from '@/lib/validation/login.schema';

/** Solo rutas internas: evita redirecciones abiertas con `?next=`. */
function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/catalog';
}

/**
 * Inicio de sesión (HU-03). Las credenciales van por POST en el cuerpo (ADR-001); el error de
 * credenciales es el mismo mensaje para usuario y contraseña (ADR-007).
 */
export function LoginForm() {
  const { login } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<{ message: string; requestId?: string } | null>(null);
  const expired = params.get('expired') === '1';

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
      await login(values.username, values.password);
      router.replace(safeNext(params.get('next')));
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
      <h2 className="text-[22px] leading-7 font-[750] [font-stretch:110%]">Inicia sesión</h2>
      {apiError ? (
        <Alert tone="danger">{apiError.message}.</Alert>
      ) : (
        expired && <Alert tone="warn">La sesión expiró. Inicia sesión de nuevo.</Alert>
      )}
      <Field id="username" label="Correo" error={errors.username?.message}>
        <Input
          id="username"
          type="email"
          autoComplete="username"
          placeholder="nombre@prueba.local"
          aria-invalid={errors.username ? true : undefined}
          aria-describedby={describedBy('username', errors.username?.message)}
          {...register('username')}
        />
      </Field>
      <Field id="password" label="Contraseña" error={errors.password?.message}>
        <span className="relative block">
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Tu contraseña"
            className="pr-24"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={describedBy('password', errors.password?.message)}
            {...register('password')}
          />
          <Button
            variant="ghost"
            size="sm"
            className="absolute top-1 right-1"
            aria-pressed={showPassword}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? 'Ocultar' : 'Mostrar'}
          </Button>
        </span>
      </Field>
      <Button type="submit" block disabled={isSubmitting}>
        {isSubmitting ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  );
}
