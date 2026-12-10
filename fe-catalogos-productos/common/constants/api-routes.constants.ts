/** Rutas de la API (contrato, sección 5). Solo las usan los adaptadores HTTP de `core`. */
export const ApiRoute = {
  Login: '/auth/login',
  Refresh: '/auth/refresh',
  Logout: '/auth/logout',
  Me: '/auth/me',
  ChangePassword: '/auth/change-password',
  Users: '/users',
  Roles: '/roles',
  Permissions: '/permissions',
  Categories: '/categories',
  Products: '/products',
} as const;

export const HttpHeader = { ContentType: 'Content-Type' } as const;
export const MediaType = { Json: 'application/json' } as const;

const segment = encodeURIComponent;

/** Rutas de la API con parámetros. */
export const apiPath = {
  resetPassword: (username: string) => `/auth/users/${segment(username)}/reset-password`,
  user: (username: string) => `${ApiRoute.Users}/${segment(username)}`,
  role: (code: string) => `${ApiRoute.Roles}/${segment(code)}`,
  subcategories: (categoryCode: string) =>
    `${ApiRoute.Categories}/${segment(categoryCode)}/subcategories`,
  product: (id: number) => `${ApiRoute.Products}/${id}`,
};
