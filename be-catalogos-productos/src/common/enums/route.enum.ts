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
}

/** Parámetros de ruta (`:username` en `Route.ResetPassword`). */
export enum RouteParam {
  Username = 'username',
}
