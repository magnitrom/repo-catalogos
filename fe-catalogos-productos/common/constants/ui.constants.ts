/** Claves de `localStorage`. Solo `lib/preferences` las usa (D-11). */
export const StorageKey = {
  SidebarCollapsed: 'catalogo-upc.sidebar-collapsed',
} as const;

/** Eventos propios del navegador. */
export const BrowserEvent = {
  SidebarChanged: 'catalogo-upc:sidebar',
} as const;

export const UiTiming = {
  /** Tiempo que el aviso de éxito queda en pantalla. */
  ToastMs: 4000,
  /** Latencia simulada de los datos de maquetación. */
  MockLatencyMs: 250,
} as const;

/** Por debajo de este ancho la barra lateral empieza contraída si no hay preferencia guardada. */
export const SIDEBAR_COLLAPSE_BELOW_PX = 1024;

/** Tecla que enfoca el buscador del encabezado. */
export const SEARCH_SHORTCUT_KEY = '/';

/** Elementos donde una tecla se escribe en vez de activar un atajo. */
export const TYPING_TAGS = ['INPUT', 'TEXTAREA', 'SELECT'] as const;

/** Color de pasillo por categoría (tokens de `globals.css`); las desconocidas usan el neutro. */
export const AISLE_COLORS: Readonly<Record<string, string>> = {
  BEB: 'bg-aisle-beb',
  LAC: 'bg-aisle-lac',
  SNK: 'bg-aisle-snk',
  LIM: 'bg-aisle-lim',
  PAN: 'bg-aisle-pan',
};
export const AISLE_COLOR_FALLBACK = 'bg-aisle-none';
