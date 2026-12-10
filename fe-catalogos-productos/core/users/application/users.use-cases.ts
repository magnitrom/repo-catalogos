import type { UsersGateway } from './users.gateway';
import type { CreatedUser, ManagedUser, TemporaryPassword } from '../domain/managed-user';

/** Casos de uso de la administración de usuarios. */
export function createUsersUseCases(gateway: UsersGateway) {
  return {
    /** Ordenados por correo para encontrar a alguien de un vistazo. */
    listUsers: async (): Promise<ManagedUser[]> =>
      (await gateway.list()).sort((a, b) => a.username.localeCompare(b.username)),

    /** El correo se envía en minúsculas y sin espacios, como lo guarda la API. */
    createUser: (username: string, role: string): Promise<CreatedUser> =>
      gateway.create({ username: username.trim().toLowerCase(), role }),

    changeRole: (username: string, role: string): Promise<ManagedUser> =>
      gateway.update(username, { role }),

    /** `false` desactiva la cuenta y la API cierra sus sesiones. */
    setActive: (username: string, active: boolean): Promise<ManagedUser> =>
      gateway.update(username, { active }),

    resetPassword: (username: string): Promise<TemporaryPassword> =>
      gateway.resetPassword(username),
  };
}

export type UsersUseCases = ReturnType<typeof createUsersUseCases>;
