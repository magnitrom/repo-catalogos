/**
 * Permisos del contrato (RBAC en base, ADR-018 de la API). Formato `recurso:acción`. El Front solo
 * los usa para mostrar u ocultar controles: la API decide en cada petición.
 */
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
}
