import { pageMetadata } from '@/common/i18n/metadata';
import { RolesScreen } from '@/components/roles/RolesScreen';

export const generateMetadata = pageMetadata('roles');

export default function RolesPage() {
  return <RolesScreen />;
}
