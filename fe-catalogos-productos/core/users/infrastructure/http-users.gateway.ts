import { ApiRoute, apiPath } from '@/common/constants';
import type { Page } from '@/core/shared/domain/table-query';
import type { HttpClient } from '@/core/shared/infrastructure/http-client';
import { listQueryString, readPage } from '@/core/shared/infrastructure/paged-list';
import type { ApiSortFields } from '@/core/shared/infrastructure/paged-list';
import type { UsersGateway } from '../application/users.gateway';
import { USER_TABLE_RULES } from '../domain/managed-user';
import type {
  CreatedUser,
  ManagedUser,
  NewUser,
  TemporaryPassword,
  UserChanges,
  UserQuery,
  UserSortKey,
} from '../domain/managed-user';

/** Columna de la lista → campo del contrato para `?sort=`. */
const SORT_FIELDS: ApiSortFields<UserSortKey> = {
  username: { field: 'username' },
  role: { field: 'role' },
  // En pantalla, ascendente pone primero las activas; en la API `active` ascendente empieza por false.
  status: { field: 'active', reverse: true },
  added: { field: 'createdAt' },
};

/** Adaptador HTTP de usuarios (diseño HU-03 de la API, 5.12). */
export class HttpUsersGateway implements UsersGateway {
  constructor(private readonly http: HttpClient) {}

  async search(query: UserQuery): Promise<Page<ManagedUser>> {
    const body = await this.http.get<Page<ManagedUser> | ManagedUser[]>(
      ApiRoute.Users + listQueryString(query, SORT_FIELDS),
    );
    return readPage(body, query, USER_TABLE_RULES);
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
