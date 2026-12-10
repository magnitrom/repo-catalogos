/** Permisos del sistema (RBAC, ADR-018). Formato `recurso:acción`. */
export enum Permission {
  ProductsRead = 'products:read',
  ProductsCreate = 'products:create',
  ProductsUpdate = 'products:update',
  ProductsDelete = 'products:delete',
  CatalogRead = 'catalog:read',
  UsersResetPassword = 'users:reset-password',
  UsersRead = 'users:read',
  UsersManage = 'users:manage',
  RolesRead = 'roles:read',
  RolesManage = 'roles:manage',
  ImportsRead = 'imports:read',
  ImportsCreate = 'imports:create',
}
