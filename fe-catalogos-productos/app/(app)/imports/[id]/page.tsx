import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { ImportSummaryScreen } from '@/components/imports/ImportSummaryScreen';

export const generateMetadata = pageMetadata('importBatch');

// Lee el id y el filtro de filas de la URL: va dentro de `<Suspense>`.
export default function ImportBatchPage() {
  return (
    <Suspense>
      <ImportSummaryScreen />
    </Suspense>
  );
}
