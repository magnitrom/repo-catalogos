import type { AuthGateway } from './auth.gateway';
import type { PasswordChange, User } from '../domain/user';

/** Casos de uso de la sesión. La interfaz solo habla con estos, nunca con el adaptador. */
export function createAuthUseCases(gateway: AuthGateway) {
  return {
    /** Las credenciales viajan en el cuerpo de un POST (ADR-001); el correo, sin espacios. */
    login: (username: string, password: string): Promise<User> =>
      gateway.login({ username: username.trim(), password }),

    /** Cierra la sesión en la API; si la API no responde, la sesión local termina igual. */
    logout: async (): Promise<void> => {
      await gateway.logout().catch(() => undefined);
    },

    restoreSession: (): Promise<User> => gateway.me(),

    /** Cambia la contraseña y devuelve el usuario ya sin la marca de contraseña temporal. */
    changePassword: async (change: PasswordChange): Promise<User> => {
      await gateway.changePassword(change);
      return gateway.me();
    },
  };
}

export type AuthUseCases = ReturnType<typeof createAuthUseCases>;
