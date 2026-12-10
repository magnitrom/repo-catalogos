import type { ReactNode } from 'react';
import { PageTransition } from '@/components/ui/organisms/PageTransition';

/** Entre el detalle de un producto y su edición. */
export default function ProductTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
