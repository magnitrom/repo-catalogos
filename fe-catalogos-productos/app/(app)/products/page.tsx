import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { ProductsScreen } from '@/components/products/ProductsScreen';
import { ProductTableSkeleton } from '@/components/products/ProductTable';

export const generateMetadata = pageMetadata('products');

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductTableSkeleton />}>
      <ProductsScreen />
    </Suspense>
  );
}
