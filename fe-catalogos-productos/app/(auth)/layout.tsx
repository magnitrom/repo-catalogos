import type { ReactNode } from 'react';

/** Acceso: fondo papel con el ritmo de la góndola y una columna centrada, sin navegación. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-start bg-paper bg-[repeating-linear-gradient(90deg,transparent_0_46px,rgb(26_33_56/0.035)_46px_48px)] px-4 pt-16 pb-12 sm:place-items-center sm:pt-12">
      <div className="w-full max-w-[400px]">{children}</div>
    </main>
  );
}
