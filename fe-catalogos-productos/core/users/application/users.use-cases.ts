import type { UsersGateway } from './users.gateway';
import type { Page } from '@/core/shared/domain/table-query';
import type {
  CreatedUser,
  ManagedUser,
  TemporaryPassword,
  UserQuery,
} from '../domain/managed-user';

/** Casos de uso de la administración de usuarios. */
export function createUsersUseCases(gateway: UsersGateway) {
  return {
    /** Sin orden elegido, la API los da por antigüedad (contrato, 5.5). */
    searchUsers: (query: UserQuery): Promise<Page<ManagedUser>> => gateway.search(query),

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
