import { Module } from '@nestjs/common';
import type { PasswordHasher } from '../auth/application/password-hasher.port';
import type { SessionRepository } from '../auth/application/session-repository.port';
import { AuthModule } from '../auth/auth.module';
import type { Clock } from '../common/application/clock.port';
import type { RandomSource } from '../common/application/random-source.port';
import { InjectionToken } from '../common/constants';
import { CreateRole } from './application/create-role.use-case';
import { CreateUser } from './application/create-user.use-case';
import { DeleteRole } from './application/delete-role.use-case';
import { GetRole } from './application/get-role.use-case';
import { GetUser } from './application/get-user.use-case';
import { ListPermissions } from './application/list-permissions.use-case';
import { ListRoles } from './application/list-roles.use-case';
import { ListUsers } from './application/list-users.use-case';
import type { RoleRepository } from './application/role-repository.port';
import { UpdateRole } from './application/update-role.use-case';
import { UpdateUser } from './application/update-user.use-case';
import type { UserAdminRepository } from './application/user-admin-repository.port';
import { PrismaRoleRepository } from './infrastructure/prisma-role.repository';
import { PrismaUserAdminRepository } from './infrastructure/prisma-user-admin.repository';
import { RolesController } from './interfaces/http/roles.controller';
import { UsersController } from './interfaces/http/users.controller';

const { RoleRepository: R, UserAdminRepository: U } = InjectionToken;

/** Casos de uso que solo dependen del repositorio de roles. */
const roleUseCases = [ListRoles, GetRole, CreateRole, UpdateRole, DeleteRole].map((UseCase) => ({
  provide: UseCase,
  inject: [R],
  useFactory: (roles: RoleRepository) => new UseCase(roles),
}));

/** Administración de usuarios y roles (diseño HU-03, 5.12). Usa la sesión y los permisos de `auth`. */
@Module({
  imports: [AuthModule],
  controllers: [RolesController, UsersController],
  providers: [
    { provide: R, useClass: PrismaRoleRepository },
    { provide: U, useClass: PrismaUserAdminRepository },
    { provide: ListPermissions, useFactory: () => new ListPermissions() },
    ...roleUseCases,
    {
      provide: ListUsers,
      inject: [U],
      useFactory: (users: UserAdminRepository) => new ListUsers(users),
    },
    {
      provide: GetUser,
      inject: [U],
      useFactory: (users: UserAdminRepository) => new GetUser(users),
    },
    {
      provide: CreateUser,
      inject: [U, R, InjectionToken.PasswordHasher, InjectionToken.RandomSource],
      useFactory: (
        users: UserAdminRepository,
        roles: RoleRepository,
        hasher: PasswordHasher,
        random: RandomSource,
      ) => new CreateUser(users, roles, hasher, random),
    },
    {
      provide: UpdateUser,
      inject: [U, R, InjectionToken.SessionRepository, InjectionToken.Clock],
      useFactory: (
        users: UserAdminRepository,
        roles: RoleRepository,
        sessions: SessionRepository,
        clock: Clock,
      ) => new UpdateUser(users, roles, sessions, clock),
    },
  ],
})
export class UsersModule {}
