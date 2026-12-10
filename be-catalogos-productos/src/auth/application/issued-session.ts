import type { UserView } from '../domain/user';

/** Resultado de login y refresh: tokens para las cookies y el usuario para el Front. */
export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
  /** Fin absoluto de la sesión: `Max-Age` de las cookies. */
  expiresAt: Date;
  user: UserView;
}
