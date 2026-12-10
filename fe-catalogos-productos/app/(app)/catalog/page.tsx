import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { CatalogScreen } from '@/components/catalog/CatalogScreen';

export const generateMetadata = pageMetadata('catalog');

export default function CatalogPage() {
  return (
    <Suspense>
      <CatalogScreen />
    </Suspense>
  );
}
