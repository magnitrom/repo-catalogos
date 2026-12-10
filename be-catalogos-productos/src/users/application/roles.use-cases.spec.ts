import { PERMISSION_DESCRIPTIONS } from '../../common/constants';
import { Permission, Role } from '../../common/enums';
import {
  AdminOnlyPermissionError,
  RoleAlreadyExistsError,
  RoleInUseError,
  RoleNotFoundError,
  RoleProtectedError,
  UnknownPermissionError,
} from '../domain/users.errors';
import { CreateRole } from './create-role.use-case';
import { DeleteRole } from './delete-role.use-case';
import { GetRole } from './get-role.use-case';
import { ListPermissions } from './list-permissions.use-case';
import { ListRoles } from './list-roles.use-case';
import { UpdateRole } from './update-role.use-case';
import { InMemoryDirectory, InMemoryRoleRepository } from './users.test-doubles';

function setup() {
  const dir = new InMemoryDirectory();
  const roles = new InMemoryRoleRepository(dir);
  return {
    dir,
    listRoles: new ListRoles(roles),
    getRole: new GetRole(roles),
    createRole: new CreateRole(roles),
    updateRole: new UpdateRole(roles),
    deleteRole: new DeleteRole(roles),
  };
}

const LECTOR = { code: 'lector', name: 'Lector', permissions: [Permission.ProductsRead] };

describe('ListPermissions', () => {
  it('devuelve el catálogo completo con su descripción', () => {
    const permissions = new ListPermissions().execute();
    expect(permissions).toHaveLength(Object.values(Permission).length);
    expect(permissions).toContainEqual({
      code: Permission.RolesManage,
      description: PERMISSION_DESCRIPTIONS[Permission.RolesManage],
    });
  });
});

describe('ListRoles y GetRole', () => {
  it('marca los roles del sistema y cuenta sus usuarios, activos o no', async () => {
    const { dir, listRoles, getRole } = setup();
    dir.addUser({ username: 'a@x.local', role: Role.Manager, active: false });
    const roles = await listRoles.execute();
    expect(roles.map((r) => [r.code, r.system])).toEqual([
      [Role.Admin, true],
      [Role.Manager, true],
    ]);
    expect((await getRole.execute(Role.Manager)).userCount).toBe(1);
  });

  it('un rol inexistente es RoleNotFound', async () => {
    await expect(setup().getRole.execute('nadie')).rejects.toBeInstanceOf(RoleNotFoundError);
  });
});

describe('CreateRole', () => {
  it('crea un rol propio sin permisos repetidos', async () => {
    const { createRole } = setup();
    const role = await createRole.execute({
      ...LECTOR,
      permissions: [Permission.ProductsRead, Permission.ProductsRead],
    });
    expect(role).toEqual({ ...LECTOR, system: false, userCount: 0 });
  });

  it('un código repetido o de un rol del sistema es RoleAlreadyExists', async () => {
    const { createRole } = setup();
    await createRole.execute(LECTOR);
    await expect(createRole.execute(LECTOR)).rejects.toBeInstanceOf(RoleAlreadyExistsError);
    for (const code of Object.values(Role)) {
      await expect(createRole.execute({ ...LECTOR, code })).rejects.toBeInstanceOf(
        RoleAlreadyExistsError,
      );
    }
  });

  it('un permiso desconocido o una lista vacía es UnknownPermission', async () => {
    const { createRole } = setup();
    for (const permissions of [['products:fly'], []]) {
      await expect(createRole.execute({ ...LECTOR, permissions })).rejects.toBeInstanceOf(
        UnknownPermissionError,
      );
    }
  });

  it.each([Permission.UsersManage, Permission.RolesManage, Permission.UsersResetPassword])(
    '%s es exclusivo de admin',
    async (permission) => {
      const { createRole } = setup();
      await expect(
        createRole.execute({ ...LECTOR, permissions: [Permission.ProductsRead, permission] }),
      ).rejects.toBeInstanceOf(AdminOnlyPermissionError);
    },
  );
});

describe('UpdateRole', () => {
  it('reemplaza nombre y permisos', async () => {
    const { createRole, updateRole } = setup();
    await createRole.execute(LECTOR);
    const role = await updateRole.execute(LECTOR.code, {
      name: 'Lectura',
      permissions: [Permission.CatalogRead],
    });
    expect(role).toMatchObject({ name: 'Lectura', permissions: [Permission.CatalogRead] });
  });

  it('no edita roles del sistema ni da permisos exclusivos de admin', async () => {
    const { createRole, updateRole } = setup();
    for (const code of Object.values(Role)) {
      await expect(updateRole.execute(code, LECTOR)).rejects.toBeInstanceOf(RoleProtectedError);
    }
    await createRole.execute(LECTOR);
    await expect(
      updateRole.execute(LECTOR.code, { ...LECTOR, permissions: [Permission.RolesManage] }),
    ).rejects.toBeInstanceOf(AdminOnlyPermissionError);
  });

  it('un rol inexistente es RoleNotFound', async () => {
    await expect(setup().updateRole.execute('nadie', LECTOR)).rejects.toBeInstanceOf(
      RoleNotFoundError,
    );
  });
});

describe('DeleteRole', () => {
  it('elimina un rol propio sin usuarios', async () => {
    const { dir, createRole, deleteRole } = setup();
    await createRole.execute(LECTOR);
    await deleteRole.execute(LECTOR.code);
    expect(dir.roles.has(LECTOR.code)).toBe(false);
  });

  it('protege los del sistema, rechaza uno con usuarios y uno inexistente', async () => {
    const { dir, createRole, deleteRole } = setup();
    for (const code of Object.values(Role)) {
      await expect(deleteRole.execute(code)).rejects.toBeInstanceOf(RoleProtectedError);
    }
    await createRole.execute(LECTOR);
    dir.addUser({ username: 'l@x.local', role: LECTOR.code, active: false });
    await expect(deleteRole.execute(LECTOR.code)).rejects.toBeInstanceOf(RoleInUseError);
    await expect(deleteRole.execute('nadie')).rejects.toBeInstanceOf(RoleNotFoundError);
  });
});
