import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CatalogColumns } from '@/components/catalog/CatalogColumns';

export const metadata: Metadata = { title: 'Catálogo · Catálogo UPC' };

export default function CatalogPage() {
  return (
    <Suspense>
      <CatalogColumns />
    </Suspense>
  );
}
