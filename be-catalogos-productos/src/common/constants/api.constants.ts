/** Versión del contrato publicado en `docs/CONTRACT.md` y en OpenAPI. */
export const API_VERSION = '1.1';

/** Esquemas de seguridad declarados en OpenAPI. */
export const ApiSecurity = {
  Cookie: 'cookie',
  Bearer: 'bearer',
} as const;
