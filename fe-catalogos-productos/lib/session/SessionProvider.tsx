'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import * as api from '@/lib/api/client';
import type { Permission, User } from '@/lib/contracts/types';

type SessionState =
  | { status: 'loading'; user: null }
  | { status: 'authenticated'; user: User }
  | { status: 'anonymous'; user: null };

interface SessionValue {
  status: SessionState['status'];
  user: User | null;
  /** Inicia sesión y guarda el usuario en memoria. Lanza el error de la API si falla. */
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  /** Solo para mostrar u ocultar controles: la API decide en cada petición. */
  can: (permission: Permission) => boolean;
}

const SessionContext = createContext<SessionValue | null>(null);

/**
 * Sesión en memoria (D-09). Al montar pide `GET /auth/me`; el navegador no guarda rol, nombre ni
 * token: la autenticación viaja en la cookie httpOnly de la API (ADR-004).
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: 'loading', user: null });

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((user) => active && setState({ status: 'authenticated', user }))
      .catch(() => active && setState({ status: 'anonymous', user: null }));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const user = await api.login(username, password);
    setState({ status: 'authenticated', user });
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setState({ status: 'anonymous', user: null });
    }
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      status: state.status,
      user: state.user,
      login,
      logout,
      can: (permission) => state.user?.permissions.includes(permission) ?? false,
    }),
    [state, login, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession debe usarse dentro de SessionProvider');
  return value;
}
