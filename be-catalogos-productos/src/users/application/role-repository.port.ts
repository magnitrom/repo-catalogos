import type { Permission } from '../../common/enums';

export interface RoleRecord {
  code: string;
  name: string;
  permissions: Permission[];
  userCount: number;
}

/** Roles y su matriz de permisos. */
export interface RoleRepository {
  list(): Promise<RoleRecord[]>;
  findByCode(code: string): Promise<RoleRecord | null>;
  /** @throws RoleAlreadyExistsError si el código ya existe (también si se creó en paralelo). */
  create(role: { code: string; name: string; permissions: Permission[] }): Promise<RoleRecord>;
  /** Reemplaza nombre y permisos. @throws RoleNotFoundError */
  update(code: string, change: { name: string; permissions: Permission[] }): Promise<RoleRecord>;
  /** @throws RoleInUseError si tiene usuarios, aunque se le asignaran en paralelo. */
  delete(code: string): Promise<void>;
}
