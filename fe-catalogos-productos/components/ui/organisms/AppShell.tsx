'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Suspense, useEffect } from 'react';
import type { ReactNode } from 'react';
import { AppRoute, appPath } from '@/common/constants';
import { useSession } from '@/lib/session/SessionProvider';
import { BrandMark } from '../atoms/Brand';
import { AppHeader } from './AppHeader';
import { MobileTabBar } from './MobileTabBar';
import { Sidebar } from './Sidebar';

/** Pantalla mínima mientras se sabe si hay sesión: solo la marca, sin datos. */
export function ShellLoading() {
  const t = useTranslations('app');
  return (
    <div
      className="grid min-h-dvh place-items-center"
      role="status"
      aria-label={t('checkingSession')}
    >
      <BrandMark size={40} />
    </div>
  );
}

/**
 * Marco de las pantallas con sesión: barra lateral, encabezado y contenido. No muestra nada
 * hasta saber si hay sesión (`GET /auth/me`); sin sesión, lleva al login y recuerda a dónde iba.
 * Con una contraseña temporal, la API solo deja cambiarla: se lleva a esa pantalla.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations('app');
  const { status, user, expired } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const mustChangePassword = user?.mustChangePassword ?? false;

  useEffect(() => {
    if (status === 'anonymous') router.replace(appPath.login(pathname, expired));
    else if (mustChangePassword) router.replace(AppRoute.ChangePassword);
  }, [status, mustChangePassword, expired, router, pathname]);

  if (status !== 'authenticated' || mustChangePassword) return <ShellLoading />;

  return (
    <div className="flex min-h-dvh">
      <a
        href="#contenido"
        className="focus-ring sr-only z-50 rounded-control bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('skipToContent')}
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
