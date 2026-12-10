import { Permission } from '../enums/permission.enum';
import { Role } from '../enums/role.enum';

export const PERMISSION_DESCRIPTIONS: Readonly<Record<Permission, string>> = {
  [Permission.ProductsRead]: 'Consultar productos',
  [Permission.ProductsCreate]: 'Crear productos',
  [Permission.ProductsUpdate]: 'Editar productos',
  [Permission.ProductsDelete]: 'Eliminar productos',
  [Permission.CatalogRead]: 'Consultar categorías y subcategorías',
  [Permission.UsersResetPassword]: 'Restablecer la contraseña de un usuario',
};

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
