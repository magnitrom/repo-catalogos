/** Versión del contrato publicado en `docs/CONTRACT.md` y en OpenAPI. */
export const API_VERSION = '1.1';

/** Paginado de los listados (diseño 010, 4.2). */
export const PageDefaults = {
  Page: 1,
  PageSize: 20,
  PageSizeMax: 100,
  PageMax: 2_147_483_647,
  SearchMax: 100,
} as const;

/** Esquemas de seguridad declarados en OpenAPI. */
export const ApiSecurity = {
  Cookie: 'cookie',
  Bearer: 'bearer',
} as const;
