/** Permisos del sistema (RBAC, ADR-018). Formato `recurso:acción`. */
export const Permission = {
  ProductsRead: 'products:read',
  ProductsCreate: 'products:create',
  ProductsUpdate: 'products:update',
  ProductsDelete: 'products:delete',
  CatalogRead: 'catalog:read',
  UsersResetPassword: 'users:reset-password',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const PERMISSION_DESCRIPTIONS: Record<Permission, string> = {
  'products:read': 'Consultar productos',
  'products:create': 'Crear productos',
  'products:update': 'Editar productos',
  'products:delete': 'Eliminar productos',
  'catalog:read': 'Consultar categorías y subcategorías',
  'users:reset-password': 'Restablecer la contraseña de un usuario',
};

export const Role = { Admin: 'admin', Manager: 'manager' } as const;
export type Role = (typeof Role)[keyof typeof Role];

/** Matriz rol → permisos que siembra la carga inicial. La API la lee de la base, no de aquí. */
export const ROLE_DEFINITIONS: Record<Role, { name: string; permissions: Permission[] }> = {
  admin: { name: 'Administrador', permissions: Object.values(Permission) },
  manager: { name: 'Gerencia', permissions: [Permission.ProductsRead, Permission.CatalogRead] },
};
