import type { IconName } from '../atoms/Icon';
import type { Permission } from '@/lib/contracts/types';

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Solo se muestra con este permiso; la API decide igual en cada petición. */
  permission: Permission;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/catalog', label: 'Catálogo', icon: 'columns', permission: 'catalog:read' },
  { href: '/products', label: 'Productos', icon: 'list', permission: 'products:read' },
  { href: '/users', label: 'Usuarios', icon: 'users', permission: 'users:read' },
];

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
