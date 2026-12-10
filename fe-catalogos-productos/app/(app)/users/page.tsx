import type { Metadata } from 'next';
import { UsersScreen } from '@/components/users/UsersScreen';

export const metadata: Metadata = { title: 'Usuarios · Catálogo UPC' };

export default function UsersPage() {
  return <UsersScreen />;
}
