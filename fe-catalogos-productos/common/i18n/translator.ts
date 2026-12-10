import { createTranslator } from 'next-intl';
import { DEFAULT_LOCALE } from '../constants';
import messages from './messages/es.json';

/**
 * Traductor para código fuera de React: esquemas de Zod y adaptadores de maquetación. Los
 * componentes usan `useTranslations` o `getTranslations`.
 */
export const translate = createTranslator({ locale: DEFAULT_LOCALE, messages });
