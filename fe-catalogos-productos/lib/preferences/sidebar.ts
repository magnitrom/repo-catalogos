import { BrowserEvent, SIDEBAR_COLLAPSE_BELOW_PX, StorageKey } from '@/common/constants';

/**
 * Preferencia de interfaz: barra lateral contraída (D-11). Es el único módulo que toca
 * `localStorage`; nunca guarda datos de sesión.
 */

const STORAGE_EVENT = 'storage';

export function readSidebarCollapsed(): boolean {
  const stored = window.localStorage.getItem(StorageKey.SidebarCollapsed);
  if (stored === null) return window.innerWidth < SIDEBAR_COLLAPSE_BELOW_PX;
  return stored === String(true);
}

export function writeSidebarCollapsed(collapsed: boolean): void {
  window.localStorage.setItem(StorageKey.SidebarCollapsed, String(collapsed));
  window.dispatchEvent(new Event(BrowserEvent.SidebarChanged));
}

/** Avisa cuando cambia la preferencia, en esta pestaña o en otra. */
export function subscribeSidebarCollapsed(onChange: () => void): () => void {
  window.addEventListener(BrowserEvent.SidebarChanged, onChange);
  window.addEventListener(STORAGE_EVENT, onChange);
  return () => {
    window.removeEventListener(BrowserEvent.SidebarChanged, onChange);
    window.removeEventListener(STORAGE_EVENT, onChange);
  };
}
