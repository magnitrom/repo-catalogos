'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Permission } from '@/common/enums';
import { hasPermission } from '@/core/auth/domain/user';
import type { PasswordChange, User } from '@/core/auth/domain/user';
import { useServices } from '@/lib/services/ServicesProvider';

type SessionState =
  | { status: 'loading'; user: null; expired: false }
  | { status: 'authenticated'; user: User; expired: false }
  /** `expired`: la sesión terminó en la API (no fue un cierre voluntario). */
  | { status: 'anonymous'; user: null; expired: boolean };

interface SessionValue {
  status: SessionState['status'];
  user: User | null;
  expired: boolean;
  /** Inicia sesión y guarda el usuario en memoria. Lanza el error de la API si falla. */
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  changePassword: (change: PasswordChange) => Promise<User>;
  /** Solo para mostrar u ocultar controles: la API decide en cada petición. */
  can: (permission: Permission) => boolean;
}

const LOADING: SessionState = { status: 'loading', user: null, expired: false };
const ANONYMOUS: SessionState = { status: 'anonymous', user: null, expired: false };

const SessionContext = createContext<SessionValue | null>(null);

/**
 * Sesión en memoria (D-09). Al montar pide `GET /auth/me`; el navegador no guarda rol, nombre ni
 * token: la autenticación viaja en cookies httpOnly de la API (ADR-004).
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const { auth, catalog, sessionExpired } = useServices();
  const [state, setState] = useState<SessionState>(LOADING);

  useEffect(() => {
    let active = true;
    auth.restoreSession().then(
      (user) => active && setState({ status: 'authenticated', user, expired: false }),
      () => active && setState(ANONYMOUS),
    );
    return () => {
      active = false;
    };
  }, [auth]);

  // Un 401 sin refresh posible solo cuenta como «expiró» si había una sesión abierta.
  useEffect(
    () =>
      sessionExpired.subscribe(() =>
        setState((current) =>
          current.status === 'authenticated'
            ? { status: 'anonymous', user: null, expired: true }
            : current,
        ),
      ),
    [sessionExpired],
  );

  const login = useCallback(
    async (username: string, password: string) => {
      const user = await auth.login(username, password);
      setState({ status: 'authenticated', user, expired: false });
      return user;
    },
    [auth],
  );

  const logout = useCallback(async () => {
    await auth.logout();
    catalog.clearCache();
    setState(ANONYMOUS);
  }, [auth, catalog]);

  const changePassword = useCallback(
    async (change: PasswordChange) => {
      const user = await auth.changePassword(change);
      setState({ status: 'authenticated', user, expired: false });
      return user;
    },
    [auth],
  );

  const value = useMemo<SessionValue>(
    () => ({
      status: state.status,
      user: state.user,
      expired: state.expired,
      login,
      logout,
      changePassword,
      can: (permission) => hasPermission(state.user, permission),
    }),
    [state, login, logout, changePassword],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession debe usarse dentro de SessionProvider');
  return value;
}
