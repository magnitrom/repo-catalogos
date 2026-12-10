import type { SessionRepository } from '../../auth/application/session-repository.port';
import { UserNotFoundError } from '../../auth/domain/auth.errors';
import type { Actor } from '../../auth/domain/user';
import { normalizeUsername } from '../../auth/domain/username';
import type { Clock } from '../../common/application/clock.port';
import type { ManagedUserView, UserChange } from '../domain/managed-user';
import { RoleNotFoundError, SelfModificationNotAllowedError } from '../domain/users.errors';
import type { RoleRepository } from './role-repository.port';
import type { UserAdminRepository } from './user-admin-repository.port';

/**
 * Cambia el rol o el estado de otra cuenta. El rol nuevo aplica en la petición siguiente sin
 * cerrar sesión; desactivar cierra todas sus sesiones. Quedarse sin admins activos lo impide el
 * repositorio en la misma transacción.
 */
export class UpdateUser {
  constructor(
    private readonly users: UserAdminRepository,
    private readonly roles: RoleRepository,
    private readonly sessions: Pick<SessionRepository, 'revokeUserSessions'>,
    private readonly clock: Clock,
  ) {}

  async execute(actor: Actor, username: string, change: UserChange): Promise<ManagedUserView> {
    const user = await this.users.findByUsername(normalizeUsername(username));
    if (!user) throw new UserNotFoundError();
    if (user.id === actor.id) throw new SelfModificationNotAllowedError();
    if (change.role !== undefined && !(await this.roles.findByCode(change.role))) {
      throw new RoleNotFoundError();
    }

    const updated = await this.users.update(user.id, change);
    if (user.active && !updated.active) {
      await this.sessions.revokeUserSessions(user.id, this.clock.now());
    }
    return updated;
  }
}
