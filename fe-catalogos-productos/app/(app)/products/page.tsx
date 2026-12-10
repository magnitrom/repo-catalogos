import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProductsScreen } from '@/components/products/ProductsScreen';
import { ProductTableSkeleton } from '@/components/products/ProductTable';

export const metadata: Metadata = { title: 'Productos · Catálogo UPC' };

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductTableSkeleton />}>
      <ProductsScreen />
    </Suspense>
  );
}
