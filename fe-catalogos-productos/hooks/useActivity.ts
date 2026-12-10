'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useServices } from '@/lib/services/ServicesProvider';

/** Trabajos en curso: peticiones a la API o a la maquetación, y rutas que cargan. */
export function usePendingActivity(): number {
  const { activity } = useServices();
  return useSyncExternalStore(activity.subscribe, activity.pending, () => 0);
}

/** Cuenta como trabajo en curso mientras el componente esté montado (pantallas de carga). */
export function useHoldActivity(): void {
  const { activity } = useServices();
  useEffect(() => activity.begin(), [activity]);
}
