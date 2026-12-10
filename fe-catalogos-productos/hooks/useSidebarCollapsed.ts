'use client';

import { useCallback, useSyncExternalStore } from 'react';
import {
  readSidebarCollapsed,
  subscribeSidebarCollapsed,
  writeSidebarCollapsed,
} from '@/lib/preferences/sidebar';

const SERVER_COLLAPSED = () => false;

/** Barra lateral contraída o no (D-11). En el servidor se pinta expandida. */
export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    readSidebarCollapsed,
    SERVER_COLLAPSED,
  );
  const toggle = useCallback(() => writeSidebarCollapsed(!readSidebarCollapsed()), []);
  return [collapsed, toggle] as const;
}
