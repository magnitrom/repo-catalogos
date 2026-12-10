import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProductDetail } from '@/components/products/ProductDetail';

export const metadata: Metadata = { title: 'Producto · Catálogo UPC' };

export default function ProductPage() {
  return (
    <Suspense>
      <ProductDetail />
    </Suspense>
  );
}
