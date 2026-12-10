import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { DEFAULT_LOCALE } from '../constants';
import type messages from './messages/es.json';

type PageKey = keyof (typeof messages)['metadata'];

/** Plantilla del título: «Pantalla · Catálogo UPC». `%s` es el marcador de Next. */
export async function rootMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: DEFAULT_LOCALE, namespace: 'app' });
  return {
    title: { default: t('name'), template: t('titleTemplate', { page: '%s' }) },
    description: t('description'),
  };
}

/** `generateMetadata` de una página: su título sale de `metadata.<key>`. */
export function pageMetadata(key: PageKey) {
  return async (): Promise<Metadata> => {
    const t = await getTranslations({ locale: DEFAULT_LOCALE, namespace: 'metadata' });
    return { title: t(key) };
  };
}
