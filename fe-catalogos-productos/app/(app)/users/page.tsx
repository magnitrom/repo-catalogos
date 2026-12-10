import { pageMetadata } from '@/common/i18n/metadata';
import { UsersScreen } from '@/components/users/UsersScreen';

export const generateMetadata = pageMetadata('users');

export default function UsersPage() {
  return <UsersScreen />;
}
