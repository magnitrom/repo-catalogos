'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useSession } from '@/lib/session/SessionProvider';
import { BrandMark } from '../atoms/Brand';
import { AppHeader } from './AppHeader';
import { MobileTabBar } from './MobileTabBar';
import { Sidebar } from './Sidebar';

/**
 * Marco de las pantallas con sesión: barra lateral, encabezado y contenido. No muestra nada
 * hasta saber si hay sesión (`GET /auth/me`); sin sesión, lleva al login y recuerda a dónde iba.
 */
/** Pantalla mínima mientras se sabe si hay sesión: solo la marca, sin datos. */
export function ShellLoading() {
  return (
    <div
      className="grid min-h-dvh place-items-center"
      role="status"
      aria-label="Comprobando la sesión"
    >
      <BrandMark size={40} />
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'anonymous') router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  if (status !== 'authenticated') return <ShellLoading />;

  return (
    <div className="flex min-h-dvh">
      <a
        href="#contenido"
        className="focus-ring sr-only z-50 rounded-control bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<div className="h-16 border-b border-line bg-surface" />}>
          <AppHeader />
        </Suspense>
        <main id="contenido" className="flex-1 px-4 pt-6 pb-24 md:px-10 md:pt-8 md:pb-12">
          {children}
        </main>
      </div>
      <MobileTabBar />
    </div>
  );
}
