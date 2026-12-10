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
}

/** Parámetros de ruta (`:username`, `:code`). */
export enum RouteParam {
  Username = 'username',
  Code = 'code',
}
