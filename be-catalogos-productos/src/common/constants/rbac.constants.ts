import { Permission } from '../enums/permission.enum';
import { Role } from '../enums/role.enum';

export const PERMISSION_DESCRIPTIONS: Readonly<Record<Permission, string>> = {
  [Permission.ProductsRead]: 'Consultar productos',
  [Permission.ProductsCreate]: 'Crear productos',
  [Permission.ProductsUpdate]: 'Editar productos',
  [Permission.ProductsDelete]: 'Eliminar productos',
  [Permission.CatalogRead]: 'Consultar categorías y subcategorías',
  [Permission.UsersResetPassword]: 'Restablecer la contraseña de un usuario',
  [Permission.UsersRead]: 'Consultar usuarios',
  [Permission.UsersManage]: 'Crear usuarios, cambiarles el rol y desactivarlos',
  [Permission.RolesRead]: 'Consultar roles y permisos',
  [Permission.RolesManage]: 'Crear, editar y eliminar roles',
  [Permission.ImportsRead]: 'Consultar el histórico de cargas y sus reportes',
  [Permission.ImportsCreate]: 'Cargar productos desde un archivo CSV',
};

/**
 * Permisos que solo tiene `admin` y no se asignan a otro rol (diseño HU-03, 5.12): así nadie que no
 * sea admin crea admins, cambia roles ni restablece la contraseña de un admin.
 */
export const ADMIN_ONLY_PERMISSIONS: readonly Permission[] = [
  Permission.UsersManage,
  Permission.RolesManage,
  Permission.UsersResetPassword,
  Permission.ImportsRead,
  Permission.ImportsCreate,
];

export interface RoleDefinition {
  name: string;
  permissions: Permission[];
}

/** Matriz rol → permisos que siembra la carga inicial. La API la lee de la base, no de aquí. */
export const ROLE_DEFINITIONS: Readonly<Record<Role, RoleDefinition>> = {
  [Role.Admin]: { name: 'Administrador', permissions: Object.values(Permission) },
  [Role.Manager]: {
    name: 'Gerencia',
    permissions: [Permission.ProductsRead, Permission.CatalogRead],
  },
};
