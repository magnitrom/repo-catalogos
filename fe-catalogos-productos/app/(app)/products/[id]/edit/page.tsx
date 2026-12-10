import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { EditProduct } from '@/components/products/ProductEditor';

export const generateMetadata = pageMetadata('editProduct');

export default function EditProductPage() {
  return (
    <Suspense>
      <EditProduct />
    </Suspense>
  );
}
