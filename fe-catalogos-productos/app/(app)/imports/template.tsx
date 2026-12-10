import type { ReactNode } from 'react';
import { PageTransition } from '@/components/ui/organisms/PageTransition';

/**
 * La plantilla de `(app)` solo se vuelve a montar al cambiar de sección; esta, al pasar entre el
 * histórico, la nueva carga y un resumen.
 */
export default function ImportsTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
