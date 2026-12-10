/** Versión del contrato publicado en `docs/CONTRACT.md` y en OpenAPI. */
export const API_VERSION = '1.3';

/** Paginado de los listados (diseño 010, 4.2). */
export const PageDefaults = {
  Page: 1,
  PageSize: 20,
  PageSizeMax: 100,
  PageMax: 2_147_483_647,
  SearchMax: 100,
} as const;

/** Carácter que PostgreSQL no admite en `text`: la API lo rechaza con 400 antes de validar. */
export const NULL_CHAR = '\u0000';

/** Esquemas de seguridad declarados en OpenAPI. */
export const ApiSecurity = {
  Cookie: 'cookie',
  Bearer: 'bearer',
} as const;
