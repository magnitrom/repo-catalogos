import type { ReactNode } from 'react';
import { PageTransition } from '@/components/ui/organisms/PageTransition';

/**
 * La plantilla de `(app)` solo se vuelve a montar al cambiar de sección; esta, al pasar entre el
 * listado, el alta y un producto.
 */
export default function ProductsTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
