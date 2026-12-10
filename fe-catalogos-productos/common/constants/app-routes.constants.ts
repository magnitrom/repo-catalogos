import { EXPIRED_FLAG, QueryParam } from '../enums';

/** Rutas de la aplicación. Ningún componente escribe una ruta a mano. */
export const AppRoute = {
  Home: '/',
  Login: '/login',
  ChangePassword: '/change-password',
  Catalog: '/catalog',
  Products: '/products',
  NewProduct: '/products/new',
  Users: '/users',
  Roles: '/roles',
  Imports: '/imports',
  NewImport: '/imports/new',
} as const;

/** Pantalla a la que se llega tras iniciar sesión si no se pidió otra. */
export const DEFAULT_PRIVATE_ROUTE = AppRoute.Catalog;

function withQuery(path: string, params: Partial<Record<QueryParam, string | undefined>>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

/** Rutas con parámetros. */
export const appPath = {
  product: (id: number) => `${AppRoute.Products}/${id}`,
  editProduct: (id: number) => `${AppRoute.Products}/${id}/edit`,
  importBatch: (id: number) => `${AppRoute.Imports}/${id}`,
  products: (search?: string) =>
    withQuery(AppRoute.Products, { [QueryParam.Search]: search?.trim() || undefined }),
  catalog: (category?: string, subcategory?: string) =>
    withQuery(AppRoute.Catalog, {
      [QueryParam.Category]: category,
      [QueryParam.Subcategory]: subcategory,
    }),
  login: (next?: string, expired = false) =>
    withQuery(AppRoute.Login, {
      [QueryParam.Next]: next,
      [QueryParam.Expired]: expired ? EXPIRED_FLAG : undefined,
    }),
};

/** Solo rutas internas: evita redirecciones abiertas con `?next=`. */
export function safeInternalPath(path: string | null | undefined): string {
  return path && path.startsWith('/') && !path.startsWith('//') ? path : DEFAULT_PRIVATE_ROUTE;
}

/** Ruta activa: la misma o una hija. */
export function isRouteActive(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}
