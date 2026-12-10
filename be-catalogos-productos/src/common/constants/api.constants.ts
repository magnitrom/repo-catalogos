/** Versión del contrato publicado en `docs/CONTRACT.md` y en OpenAPI. */
export const API_VERSION = '1.4';

/** Paginado de los listados (diseño 010, 4.2). */
export const PageDefaults = {
  Page: 1,
  PageSize: 20,
  PageSizeMax: 100,
  PageMax: 2_147_483_647,
  SearchMax: 100,
} as const;

/** Carácter que PostgreSQL no admite en `text`: la API lo rechaza con 400 antes de validar. */
/** Tipo de contenido de `POST /imports`. */
export const MULTIPART_FORM_DATA = 'multipart/form-data';

export const NULL_CHAR = '\u0000';

/**
 * Límites de la entrada del cliente. `MaxDepth`: niveles de objetos y listas anidados; ningún cuerpo
 * de la API pasa de tres y class-transformer desborda la pila hacia los 2000.
 */
export const PayloadLimits = {
  MaxDepth: 16,
} as const;

/** Esquemas de seguridad declarados en OpenAPI. */
export const ApiSecurity = {
  Cookie: 'cookie',
  Bearer: 'bearer',
} as const;
