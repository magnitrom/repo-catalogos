import { getRequestConfig } from 'next-intl/server';
import { DEFAULT_LOCALE, DISPLAY_TIME_ZONE } from '../constants';
import messages from './messages/es.json';

/**
 * Configuración de next-intl sin rutas por idioma: la interfaz es solo en español. Agregar un
 * idioma es sumar `messages/<locale>.json` y elegirlo aquí (D-14).
 */
export default getRequestConfig(async () => ({
  locale: DEFAULT_LOCALE,
  timeZone: DISPLAY_TIME_ZONE,
  messages,
}));
