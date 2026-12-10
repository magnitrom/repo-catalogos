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
  Imports: '/imports',
} as const;

/**
 * Parámetros de los listados paginados (`GET /products`, `GET /users`). Propuestos a la API en
 * `docs/solicitudes/SOL-001-paginado-busqueda-orden.md`; la respuesta es `{ items, total, page,
 * pageSize }`.
 */
export const ApiListParam = {
  Search: 'q',
  Page: 'page',
  PageSize: 'pageSize',
  Sort: 'sort',
  Order: 'order',
  /** Filtros de `GET /products` (contrato 5.3). */
  CategoryCode: 'categoryCode',
  SubCategoryCode: 'subCategoryCode',
  /** Filtro de `GET /imports/:id/rows` (contrato 1.4). */
  Outcome: 'outcome',
} as const;

/** Mayor `pageSize` que acepta un listado de la API (contrato 5.6). */
export const API_MAX_PAGE_SIZE = 100;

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
  importBatch: (id: number) => `${ApiRoute.Imports}/${id}`,
  importProgress: (id: number) => `${ApiRoute.Imports}/${id}/progress`,
  importRows: (id: number) => `${ApiRoute.Imports}/${id}/rows`,
  importReport: (id: number) => `${ApiRoute.Imports}/${id}/report`,
};
