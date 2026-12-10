'use client';

import { useCallback, useEffect, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading'; data: undefined; error: undefined }
  | { status: 'success'; data: T; error: undefined }
  | { status: 'error'; data: undefined; error: unknown };

const LOADING = { status: 'loading', data: undefined, error: undefined } as const;

/**
 * Ejecuta una petición de `lib/api` y expone los estados explícitos de la gobernanza: cargando,
 * éxito o error. `reload` vuelve a pedir los datos (por ejemplo, tras eliminar).
 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>(LOADING);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setState({ status: 'success', data, error: undefined }),
      (error: unknown) => active && setState({ status: 'error', data: undefined, error }),
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- las dependencias las da quien llama
  }, [...deps, version]);

  const reload = useCallback(() => {
    setState(LOADING);
    setVersion((v) => v + 1);
  }, []);

  return { ...state, reload };
}
