import type messages from './messages/es.json';

// Claves de traducción tipadas: una clave inexistente no compila.
declare module 'next-intl' {
  interface AppConfig {
    Locale: 'es';
    Messages: typeof messages;
  }
}
