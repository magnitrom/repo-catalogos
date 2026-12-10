import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { ProductDetail } from '@/components/products/ProductDetail';

export const generateMetadata = pageMetadata('product');

export default function ProductPage() {
  return (
    <Suspense>
      <ProductDetail />
    </Suspense>
  );
}
