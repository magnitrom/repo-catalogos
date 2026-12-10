import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { UsersScreen } from '@/components/users/UsersScreen';

export const generateMetadata = pageMetadata('users');

// La pantalla lee la búsqueda, el orden y la página de la URL: va dentro de `<Suspense>`.
export default function UsersPage() {
  return (
    <Suspense>
      <UsersScreen />
    </Suspense>
  );
}
