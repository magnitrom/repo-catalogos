import type { PasswordHasher } from '../../auth/application/password-hasher.port';
import { generateTemporaryPassword } from '../../auth/domain/temporary-password';
import { normalizeUsername } from '../../auth/domain/username';
import type { RandomSource } from '../../common/application/random-source.port';
import type { ManagedUserView } from '../domain/managed-user';
import { RoleNotFoundError, UserAlreadyExistsError } from '../domain/users.errors';
import type { RoleRepository } from './role-repository.port';
import type { UserAdminRepository } from './user-admin-repository.port';

/**
 * Crea una cuenta con contraseña temporal de cambio obligatorio (ADR-020): quien la crea no conoce
 * la definitiva. La temporal se devuelve una sola vez.
 */
export class CreateUser {
  constructor(
    private readonly users: UserAdminRepository,
    private readonly roles: RoleRepository,
    private readonly hasher: PasswordHasher,
    private readonly random: RandomSource,
  ) {}

  async execute(input: {
    username: string;
    role: string;
  }): Promise<{ user: ManagedUserView; temporaryPassword: string }> {
    const username = normalizeUsername(input.username);
    if (!(await this.roles.findByCode(input.role))) throw new RoleNotFoundError();
    if (await this.users.findByUsername(username)) throw new UserAlreadyExistsError();

    const temporaryPassword = generateTemporaryPassword((max) => this.random.int(max));
    const user = await this.users.create({
      username,
      role: input.role,
      passwordHash: await this.hasher.hash(temporaryPassword),
    });
    return { user, temporaryPassword };
  }
}
