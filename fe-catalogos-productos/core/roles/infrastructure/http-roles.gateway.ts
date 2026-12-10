import { ApiRoute, apiPath } from '@/common/constants';
import type { HttpClient } from '@/core/shared/infrastructure/http-client';
import type { RolesGateway } from '../application/roles.gateway';
import type { NewRole, PermissionInfo, Role, RoleChanges } from '../domain/role';

/** Adaptador HTTP de roles y permisos (diseño HU-03 de la API, 5.13). */
export class HttpRolesGateway implements RolesGateway {
  constructor(private readonly http: HttpClient) {}

  list(): Promise<Role[]> {
    return this.http.get<Role[]>(ApiRoute.Roles);
  }

  listPermissions(): Promise<PermissionInfo[]> {
    return this.http.get<PermissionInfo[]>(ApiRoute.Permissions);
  }

  create(role: NewRole): Promise<Role> {
    return this.http.post<Role>(ApiRoute.Roles, { body: role });
  }

  update(code: string, changes: RoleChanges): Promise<Role> {
    return this.http.put<Role>(apiPath.role(code), changes);
  }

  remove(code: string): Promise<void> {
    return this.http.delete(apiPath.role(code));
  }
}
