/** Rutas de los controladores HTTP. */
export enum Route {
  Health = 'health',
  Docs = 'docs',
  Auth = 'auth',
  Login = 'login',
  Refresh = 'refresh',
  Logout = 'logout',
  Me = 'me',
  ChangePassword = 'change-password',
  ResetPassword = 'users/:username/reset-password',
  Permissions = 'permissions',
  Roles = 'roles',
  RoleByCode = 'roles/:code',
  Users = 'users',
  UserByUsername = 'users/:username',
  Products = 'products',
  ProductById = 'products/:id',
  Categories = 'categories',
  SubCategories = 'categories/:categoryCode/subcategories',
  Imports = 'imports',
  ImportById = 'imports/:id',
  ImportProgress = 'imports/:id/progress',
  ImportRows = 'imports/:id/rows',
  ImportReport = 'imports/:id/report',
}

/** Parámetros de ruta (`:username`, `:code`, `:id`, `:categoryCode`). */
export enum RouteParam {
  Username = 'username',
  Code = 'code',
  Id = 'id',
  CategoryCode = 'categoryCode',
}
