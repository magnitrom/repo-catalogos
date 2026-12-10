'use client';

import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { createServices } from '@/core/container';
import type { Services } from '@/core/container';

const ServicesContext = createContext<Services | null>(null);

/**
 * Entrega los casos de uso a la interfaz. Se crean una vez por pestaña: el cliente HTTP y las
 * cachés del catálogo viven lo que dura la visita.
 */
export function ServicesProvider({ children }: { children: ReactNode }) {
  const [services] = useState(createServices);
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices debe usarse dentro de ServicesProvider');
  return services;
}
