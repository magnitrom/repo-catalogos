import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { ImportHistorySkeleton } from '@/components/imports/ImportHistoryTable';
import { ImportsScreen } from '@/components/imports/ImportsScreen';

export const generateMetadata = pageMetadata('imports');

// La pantalla lee la búsqueda, el orden y la página de la URL: va dentro de `<Suspense>`.
export default function ImportsPage() {
  return (
    <Suspense fallback={<ImportHistorySkeleton />}>
      <ImportsScreen />
    </Suspense>
  );
}
