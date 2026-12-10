import type { ReactNode } from 'react';
import { PageTransition } from '@/components/ui/organisms/PageTransition';

export default function AppTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
