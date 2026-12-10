import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/LoginForm';
import { BrandMark, Wordmark } from '@/components/ui/atoms/Brand';

export const metadata: Metadata = { title: 'Inicia sesión · Catálogo UPC' };

export default function LoginPage() {
  return (
    <>
      <div className="flex items-center gap-3">
        <BrandMark size={34} />
        <Wordmark className="text-[28px] sm:text-[32px]" />
      </div>
      <p className="mt-2 mb-6 text-muted">Consulta y administra los productos del catálogo.</p>
      <Suspense
        fallback={
          <div className="h-[420px] rounded-panel border border-line border-t-[6px] border-t-signal bg-surface" />
        }
      >
        <LoginForm />
      </Suspense>
      <p className="mt-4 text-center text-sm text-muted">
        ¿Olvidaste tu contraseña? Pide a un administrador que la restablezca.
      </p>
    </>
  );
}
