/**
 * Cuenta el trabajo en curso que la interfaz debe señalar (peticiones, rutas que cargan). No sabe
 * nada de React: la interfaz se suscribe y decide cuándo mostrar el spinner.
 */
export interface ActivityTracker {
  /** Marca el inicio de un trabajo; devuelve la función que lo da por terminado (una sola vez). */
  begin: () => () => void;
  /** Trabajos en curso. */
  pending: () => number;
  /** Avisa cada vez que cambia la cuenta; devuelve la función que cancela la suscripción. */
  subscribe: (listener: () => void) => () => void;
}

export function createActivityTracker(): ActivityTracker {
  let pending = 0;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  return {
    begin: () => {
      pending += 1;
      notify();
      let done = false;
      return () => {
        if (done) return;
        done = true;
        pending -= 1;
        notify();
      };
    },
    pending: () => pending,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/**
 * Envuelve un adaptador para que cada método asíncrono cuente como trabajo en curso mientras su
 * promesa no termine. Se aplica en la raíz de composición, así la API y la maquetación se señalan
 * igual sin que los adaptadores lo sepan. Los métodos de `background` (sondeos que la pantalla ya
 * señala con su propio avance) no cuentan: encenderían el spinner a cada consulta.
 */
export function trackActivity<T extends object>(
  target: T,
  tracker: ActivityTracker,
  background: readonly PropertyKey[] = [],
): T {
  return new Proxy(target, {
    get(object, property, receiver) {
      const value: unknown = Reflect.get(object, property, receiver);
      if (typeof value !== 'function') return value;
      if (background.includes(property)) return value.bind(object) as unknown;
      return (...args: unknown[]) => {
        const end = tracker.begin();
        try {
          const result: unknown = value.apply(object, args);
          if (result instanceof Promise) return result.finally(end);
          end();
          return result;
        } catch (error) {
          end();
          throw error;
        }
      };
    },
  });
}
