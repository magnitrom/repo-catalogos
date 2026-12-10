import { AppRoute } from '@/common/constants';
import { Permission } from '@/common/enums';
import type { IconName } from '../atoms/Icon';

export interface NavItem {
  href: string;
  /** Clave del texto en el espacio `nav` de los mensajes. */
  labelKey: 'catalog' | 'products' | 'users' | 'roles';
  icon: IconName;
  /** Solo se muestra con este permiso; la API decide igual en cada petición. */
  permission: Permission;
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: AppRoute.Catalog,
    labelKey: 'catalog',
    icon: 'columns',
    permission: Permission.CatalogRead,
  },
  {
    href: AppRoute.Products,
    labelKey: 'products',
    icon: 'list',
    permission: Permission.ProductsRead,
  },
  { href: AppRoute.Users, labelKey: 'users', icon: 'users', permission: Permission.UsersRead },
  { href: AppRoute.Roles, labelKey: 'roles', icon: 'shield', permission: Permission.RolesRead },
];
