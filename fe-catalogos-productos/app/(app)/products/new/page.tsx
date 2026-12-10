import type { Metadata } from 'next';
import { NewProduct } from '@/components/products/ProductEditor';

export const metadata: Metadata = { title: 'Nuevo producto · Catálogo UPC' };

export default function NewProductPage() {
  return <NewProduct />;
}
