import { ROLE_DEFINITIONS } from '../../common/constants';
import { Permission, Role } from '../../common/enums';
import type { SessionRepository } from '../../auth/application/session-repository.port';
import type { ManagedUserView, UserChange } from '../domain/managed-user';
import {
  LastActiveAdminError,
  RoleAlreadyExistsError,
  RoleInUseError,
  UserAlreadyExistsError,
} from '../domain/users.errors';
import type { RoleRecord, RoleRepository } from './role-repository.port';
import type { Page } from '../../common/domain/page';
import type { UserAdminRepository, UserListQuery } from './user-admin-repository.port';

/** Dobles en memoria para los casos de uso de `users`. No se compilan a `dist`. */

export const CREATED_AT = '2026-12-09T12:00:00Z';

interface StoredUser extends ManagedUserView {
  passwordHash: string;
}

/** Roles y usuarios en memoria, compartidos por los dos repositorios como en la base. */
export class InMemoryDirectory {
  readonly roles = new Map<string, { name: string; permissions: Permission[] }>(
    (Object.keys(ROLE_DEFINITIONS) as Role[]).map((code) => [
      code,
      { name: ROLE_DEFINITIONS[code].name, permissions: [...ROLE_DEFINITIONS[code].permissions] },
    ]),
  );
  readonly users: StoredUser[] = [];

  addUser(user: Partial<StoredUser> & { username: string }): StoredUser {
    const stored: StoredUser = {
      id: this.users.length + 1,
      role: Role.Admin,
      active: true,
      mustChangePassword: false,
      createdAt: CREATED_AT,
      passwordHash: 'hash:Clave2026',
      ...user,
    };
    this.users.push(stored);
    return stored;
  }
}

function view({ passwordHash: _hash, ...user }: StoredUser): ManagedUserView {
  void _hash;
  return { ...user };
}

export class InMemoryRoleRepository implements RoleRepository {
  constructor(private readonly dir: InMemoryDirectory) {}

  list(): Promise<RoleRecord[]> {
    return Promise.resolve([...this.dir.roles.keys()].map((code) => this.record(code)!));
  }
  findByCode(code: string): Promise<RoleRecord | null> {
    return Promise.resolve(this.record(code));
  }
  create(role: { code: string; name: string; permissions: Permission[] }): Promise<RoleRecord> {
    if (this.dir.roles.has(role.code)) throw new RoleAlreadyExistsError();
    this.dir.roles.set(role.code, { name: role.name, permissions: role.permissions });
    return Promise.resolve(this.record(role.code)!);
  }
  update(code: string, change: { name: string; permissions: Permission[] }): Promise<RoleRecord> {
    this.dir.roles.set(code, { ...change });
    return Promise.resolve(this.record(code)!);
  }
  delete(code: string): Promise<void> {
    if (this.dir.users.some((u) => u.role === code)) throw new RoleInUseError();
    this.dir.roles.delete(code);
    return Promise.resolve();
  }

  private record(code: string): RoleRecord | null {
    const role = this.dir.roles.get(code);
    if (!role) return null;
    const userCount = this.dir.users.filter((u) => u.role === code).length;
    return { code, name: role.name, permissions: [...role.permissions], userCount };
  }
}

export class InMemoryUserAdminRepository implements UserAdminRepository {
  constructor(private readonly dir: InMemoryDirectory) {}

  /** Última consulta del listado: el filtrado real lo prueba la e2e contra la base. */
  lastListQuery?: UserListQuery;

  list(query: UserListQuery): Promise<Page<ManagedUserView>> {
    this.lastListQuery = query;
    const items = this.dir.users.map(view);
    const { page, pageSize } = query.page;
    return Promise.resolve({ items, total: items.length, page, pageSize });
  }
  findByUsername(username: string): Promise<ManagedUserView | null> {
    const user = this.dir.users.find((u) => u.username === username);
    return Promise.resolve(user ? view(user) : null);
  }
  create(user: { username: string; role: string; passwordHash: string }): Promise<ManagedUserView> {
    if (this.dir.users.some((u) => u.username === user.username)) {
      throw new UserAlreadyExistsError();
    }
    return Promise.resolve(view(this.dir.addUser({ ...user, mustChangePassword: true })));
  }
  update(userId: number, change: UserChange): Promise<ManagedUserView> {
    const user = this.dir.users.find((u) => u.id === userId)!;
    const after = { ...user, ...change };
    const adminsLeft = this.dir.users
      .map((u) => (u.id === userId ? after : u))
      .filter((u) => u.active && u.role === (Role.Admin as string)).length;
    if (adminsLeft === 0) throw new LastActiveAdminError();
    Object.assign(user, change);
    return Promise.resolve(view(user));
  }

  passwordHashOf(username: string): string | undefined {
    return this.dir.users.find((u) => u.username === username)?.passwordHash;
  }
}

/** Registra a quién se le cerraron las sesiones. */
export class RecordingSessions implements Pick<SessionRepository, 'revokeUserSessions'> {
  readonly revokedUsers: number[] = [];
  revokeUserSessions(userId: number): Promise<void> {
    this.revokedUsers.push(userId);
    return Promise.resolve();
  }
}
