import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EditProduct } from '@/components/products/ProductEditor';

export const metadata: Metadata = { title: 'Editar producto · Catálogo UPC' };

export default function EditProductPage() {
  return (
    <Suspense>
      <EditProduct />
    </Suspense>
  );
}
