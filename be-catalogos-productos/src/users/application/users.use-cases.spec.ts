import { FixedClock, SequenceRandom, fakeHasher } from '../../auth/application/auth.test-doubles';
import { UserNotFoundError } from '../../auth/domain/auth.errors';
import { meetsPasswordPolicy } from '../../auth/domain/password-policy';
import type { Actor } from '../../auth/domain/user';
import { Permission, Role, SortOrder, UserSortField } from '../../common/enums';
import {
  LastActiveAdminError,
  UnknownRoleError,
  SelfModificationNotAllowedError,
  UserAlreadyExistsError,
} from '../domain/users.errors';
import { CreateUser } from './create-user.use-case';
import { GetUser } from './get-user.use-case';
import { ListUsers } from './list-users.use-case';
import { UpdateUser } from './update-user.use-case';
import {
  CREATED_AT,
  InMemoryDirectory,
  InMemoryRoleRepository,
  InMemoryUserAdminRepository,
  RecordingSessions,
} from './users.test-doubles';

function setup() {
  const dir = new InMemoryDirectory();
  const admin = dir.addUser({ username: 'admin@prueba.local' });
  const manager = dir.addUser({ username: 'manager@prueba.local', role: Role.Manager });
  const roles = new InMemoryRoleRepository(dir);
  const users = new InMemoryUserAdminRepository(dir);
  const sessions = new RecordingSessions();
  const actor: Actor = {
    id: admin.id,
    username: admin.username,
    role: Role.Admin,
    permissions: Object.values(Permission),
    mustChangePassword: false,
    sessionId: 's1',
  };
  return {
    dir,
    admin,
    manager,
    actor,
    users,
    sessions,
    listUsers: new ListUsers(users),
    getUser: new GetUser(users),
    createUser: new CreateUser(users, roles, fakeHasher, new SequenceRandom([3, 17, 41, 52, 8])),
    updateUser: new UpdateUser(users, roles, sessions, new FixedClock()),
  };
}

describe('ListUsers y GetUser', () => {
  it('lista sin contraseñas y busca con el correo normalizado', async () => {
    const { listUsers, getUser, users } = setup();
    const page = { page: 1, pageSize: 20, sort: UserSortField.Username, order: SortOrder.Desc };
    const all = await listUsers.execute({ q: 'admin', role: 'admin', active: true, page });
    expect(users.lastListQuery).toEqual({ q: 'admin', role: 'admin', active: true, page });
    expect(all.items[0]).toEqual({
      id: 1,
      username: 'admin@prueba.local',
      role: Role.Admin,
      active: true,
      mustChangePassword: false,
      createdAt: CREATED_AT,
    });
    expect((await getUser.execute('  Manager@Prueba.LOCAL ')).role).toBe(Role.Manager);
    await expect(getUser.execute('nadie@x.local')).rejects.toBeInstanceOf(UserNotFoundError);
  });
});

describe('CreateUser', () => {
  it('normaliza el correo y guarda el hash de una temporal de cambio obligatorio', async () => {
    const { createUser, users } = setup();
    const { user, temporaryPassword } = await createUser.execute({
      username: ' Nuevo@Prueba.Local ',
      role: Role.Manager,
    });
    expect(user).toMatchObject({
      username: 'nuevo@prueba.local',
      role: Role.Manager,
      active: true,
      mustChangePassword: true,
    });
    expect(meetsPasswordPolicy(temporaryPassword)).toBe(true);
    expect(users.passwordHashOf('nuevo@prueba.local')).toBe(`hash:${temporaryPassword}`);
  });

  it('un rol inexistente es UnknownRole (400) y un correo repetido UserAlreadyExists', async () => {
    const { createUser } = setup();
    await expect(
      createUser.execute({ username: 'x@prueba.local', role: 'nadie' }),
    ).rejects.toBeInstanceOf(UnknownRoleError);
    await expect(
      createUser.execute({ username: 'MANAGER@prueba.local', role: Role.Manager }),
    ).rejects.toBeInstanceOf(UserAlreadyExistsError);
  });
});

describe('UpdateUser', () => {
  it('cambia el rol sin cerrar sesiones', async () => {
    const { updateUser, actor, sessions } = setup();
    const user = await updateUser.execute(actor, 'manager@prueba.local', { role: Role.Admin });
    expect(user.role).toBe(Role.Admin);
    expect(sessions.revokedUsers).toEqual([]);
  });

  it('desactivar cierra todas sus sesiones; reactivar no toca contraseña ni marca', async () => {
    const { updateUser, actor, sessions, manager, users } = setup();
    expect((await updateUser.execute(actor, manager.username, { active: false })).active).toBe(
      false,
    );
    expect(sessions.revokedUsers).toEqual([manager.id]);

    const hashBefore = users.passwordHashOf(manager.username);
    const back = await updateUser.execute(actor, manager.username, { active: true });
    expect(back).toMatchObject({ active: true, mustChangePassword: false });
    expect(users.passwordHashOf(manager.username)).toBe(hashBefore);
    expect(sessions.revokedUsers).toEqual([manager.id]);
  });

  it('nadie se cambia el rol ni se desactiva a sí mismo', async () => {
    const { updateUser, actor } = setup();
    for (const change of [{ active: false }, { role: Role.Manager }]) {
      await expect(updateUser.execute(actor, actor.username, change)).rejects.toBeInstanceOf(
        SelfModificationNotAllowedError,
      );
    }
  });

  it('desactivar o cambiar de rol al único admin activo es LastActiveAdmin', async () => {
    const { dir, updateUser, admin, sessions } = setup();
    const other = dir.addUser({ username: 'otro@prueba.local' });
    const otherActor = { ...setup().actor, id: other.id, username: other.username };
    await updateUser.execute(otherActor, admin.username, { active: false });
    sessions.revokedUsers.length = 0;

    const adminActor = { ...otherActor, id: admin.id, username: admin.username };
    for (const change of [{ active: false }, { role: Role.Manager }]) {
      await expect(updateUser.execute(adminActor, other.username, change)).rejects.toBeInstanceOf(
        LastActiveAdminError,
      );
    }
    expect(sessions.revokedUsers).toEqual([]);
  });

  it('un usuario inexistente es 404 y un rol inexistente UnknownRole', async () => {
    const { updateUser, actor } = setup();
    await expect(
      updateUser.execute(actor, 'nadie@x.local', { active: false }),
    ).rejects.toBeInstanceOf(UserNotFoundError);
    await expect(
      updateUser.execute(actor, 'manager@prueba.local', { role: 'nadie' }),
    ).rejects.toBeInstanceOf(UnknownRoleError);
  });
});
