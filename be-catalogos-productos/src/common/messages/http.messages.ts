/** Mensaje en español para las respuestas HTTP que genera el framework (ruta inexistente, JSON mal formado…). */
export const HTTP_STATUS_MESSAGES: Readonly<Record<number, string>> = {
  400: 'La solicitud no es válida',
  401: 'Inicia sesión para continuar',
  403: 'No tienes permiso para esta acción',
  404: 'El recurso solicitado no existe',
  405: 'El método no está permitido en esta ruta',
  413: 'La solicitud es demasiado grande',
  415: 'El tipo de contenido no es compatible; usa application/json',
  429: 'Demasiados intentos. Espera un minuto e inténtalo de nuevo',
};

/** Textos de la documentación OpenAPI. */
export const API_DOCS_MESSAGES = {
  title: 'API del Catálogo de Productos UPC',
  description:
    'Contrato vivo de la API. Autenticación por cookie httpOnly o Authorization: Bearer.',
} as const;
