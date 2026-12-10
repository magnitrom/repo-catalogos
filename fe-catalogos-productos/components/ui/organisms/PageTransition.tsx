import { ViewTransition } from 'react';
import type { ReactNode } from 'react';

/**
 * Transición entre pantallas. Va en el `template.tsx` de cada grupo de rutas: la plantilla se
 * vuelve a montar en cada navegación, así la pantalla que sale y la que entra disparan `exit` y
 * `enter` (los layouts persisten y nunca lo harían). Solo anima navegaciones con `<Link>` o
 * `router.push/replace`; el botón Atrás del navegador cambia la pantalla sin animación.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
