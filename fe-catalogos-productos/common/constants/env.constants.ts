import { DataSource } from '../enums';

const DEFAULT_API_URL = 'http://localhost:3000';

/**
 * Variables de entorno públicas, leídas en un solo lugar. Next las inserta al compilar, por eso se
 * nombran literalmente. Nunca hay secretos en `NEXT_PUBLIC_` (ADR-002).
 */
export const Env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL,
  /** Catálogo y productos: la API por defecto; `mock` usa la maquetación (D-10). */
  catalogSource:
    process.env.NEXT_PUBLIC_CATALOG_SOURCE === DataSource.Mock ? DataSource.Mock : DataSource.Api,
  /**
   * Carga masiva: maquetación por defecto hasta que la API publique `/imports` (contrato 1.4,
   * SOL-002); `api` usa el adaptador HTTP.
   */
  importsSource:
    process.env.NEXT_PUBLIC_IMPORTS_SOURCE === DataSource.Api ? DataSource.Api : DataSource.Mock,
} as const;

/** Idioma de la interfaz y zona horaria en que se muestran las fechas (gobernanza 4.4). */
export const DEFAULT_LOCALE = 'es';
export const DISPLAY_TIME_ZONE = 'UTC';
