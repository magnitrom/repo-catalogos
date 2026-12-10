import { pageMetadata } from '@/common/i18n/metadata';
import { NewImportScreen } from '@/components/imports/NewImportScreen';

export const generateMetadata = pageMetadata('newImport');

export default function NewImportPage() {
  return <NewImportScreen />;
}
