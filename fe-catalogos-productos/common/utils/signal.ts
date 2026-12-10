export interface Signal {
  emit: () => void;
  /** Devuelve la función que cancela la suscripción. */
  subscribe: (listener: () => void) => () => void;
}

/** Aviso sin datos entre capas que no se conocen, por ejemplo «la sesión expiró». */
export function createSignal(): Signal {
  const listeners = new Set<() => void>();
  return {
    emit: () => listeners.forEach((listener) => listener()),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
