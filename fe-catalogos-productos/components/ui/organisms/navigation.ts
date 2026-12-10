import { AppRoute } from '@/common/constants';
import { Permission } from '@/common/enums';
import type { IconName } from '../atoms/Icon';

export interface NavItem {
  href: string;
  /** Clave del texto en el espacio `nav` de los mensajes. */
  labelKey: 'catalog' | 'products' | 'imports' | 'users' | 'roles';
  /** Texto más corto para la barra inferior del móvil, si el nombre no cabe. */
  shortLabelKey?: 'importsShort';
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
  {
    href: AppRoute.Imports,
    labelKey: 'imports',
    shortLabelKey: 'importsShort',
    icon: 'upload',
    // Cargar es crear productos; la API propondrá un permiso propio (SOL-002).
    permission: Permission.ProductsCreate,
  },
  { href: AppRoute.Users, labelKey: 'users', icon: 'users', permission: Permission.UsersRead },
  { href: AppRoute.Roles, labelKey: 'roles', icon: 'shield', permission: Permission.RolesRead },
];
