import { pageMetadata } from '@/common/i18n/metadata';
import { NewProduct } from '@/components/products/ProductEditor';

export const generateMetadata = pageMetadata('newProduct');

export default function NewProductPage() {
  return <NewProduct />;
}
