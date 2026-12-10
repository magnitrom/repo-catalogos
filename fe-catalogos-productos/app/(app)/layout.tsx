import { Suspense } from 'react';
import type { ReactNode } from 'react';
import { AppShell, ShellLoading } from '@/components/ui/organisms/AppShell';

// El marco lee la ruta y la sesión, que solo existen en el navegador: se transmite tras el
// prerender detrás de este límite.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellLoading />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
