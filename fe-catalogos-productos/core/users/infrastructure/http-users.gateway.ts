import { ApiRoute, apiPath } from '@/common/constants';
import type { HttpClient } from '@/core/shared/infrastructure/http-client';
import type { UsersGateway } from '../application/users.gateway';
import type {
  CreatedUser,
  ManagedUser,
  NewUser,
  TemporaryPassword,
  UserChanges,
} from '../domain/managed-user';

/** Adaptador HTTP de usuarios (diseño HU-03 de la API, 5.12). */
export class HttpUsersGateway implements UsersGateway {
  constructor(private readonly http: HttpClient) {}

  list(): Promise<ManagedUser[]> {
    return this.http.get<ManagedUser[]>(ApiRoute.Users);
  }

  create(user: NewUser): Promise<CreatedUser> {
    return this.http.post<CreatedUser>(ApiRoute.Users, { body: user });
  }

  update(username: string, changes: UserChanges): Promise<ManagedUser> {
    return this.http.patch<ManagedUser>(apiPath.user(username), changes);
  }

  resetPassword(username: string): Promise<TemporaryPassword> {
    return this.http.post<TemporaryPassword>(apiPath.resetPassword(username));
  }
}
