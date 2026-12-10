/**
 * Preferencia de interfaz: barra lateral contraída (D-11). Es el único módulo que toca
 * `localStorage`; nunca guarda datos de sesión.
 */

const KEY = 'catalogo-upc.sidebar-collapsed';
const EVENT = 'catalogo-upc:sidebar';
/** Por debajo de este ancho la barra empieza contraída si no hay preferencia guardada. */
const COLLAPSE_BELOW_PX = 1024;

export function readSidebarCollapsed(): boolean {
  const stored = window.localStorage.getItem(KEY);
  if (stored === null) return window.innerWidth < COLLAPSE_BELOW_PX;
  return stored === 'true';
}

export function writeSidebarCollapsed(collapsed: boolean): void {
  window.localStorage.setItem(KEY, String(collapsed));
  window.dispatchEvent(new Event(EVENT));
}

/** Avisa cuando cambia la preferencia, en esta pestaña o en otra. */
export function subscribeSidebarCollapsed(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}
