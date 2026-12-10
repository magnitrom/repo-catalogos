import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { CatalogColumns } from '@/components/catalog/CatalogColumns';

export const generateMetadata = pageMetadata('catalog');

export default function CatalogPage() {
  return (
    <Suspense>
      <CatalogColumns />
    </Suspense>
  );
}
