import type { CatalogRow } from '../domain/import-policy';

export interface LoadData {
  categories: string[];
  subCategories: { code: string; categoryCode: string }[];
  products: CatalogRow[];
  permissions: { code: string; description: string }[];
  /**
   * `grantOnEveryLoad`: el rol recibe sus permisos en cada carga (solo `admin`, para que le lleguen
   * los permisos nuevos). Los demás los reciben solo cuando la carga los crea, para no revertir lo
   * editado por la API.
   */
  roles: { code: string; name: string; permissions: string[]; grantOnEveryLoad: boolean }[];
  users: { username: string; passwordHash: string; roleCode: string }[];
}

export interface ApplyResult {
  /** UPC insertados en esta ejecución; los demás ya existían y no se tocaron. */
  insertedUpcCodes: string[];
  /** Usuarios creados en esta ejecución; los existentes conservan su contraseña. */
  insertedUsers: string[];
}

/**
 * Persiste la carga en una sola transacción. Solo inserta lo que falta por clave natural
 * (código, UPC, usuario): nunca modifica ni borra lo existente.
 */
export interface LoadRepository {
  apply(data: LoadData): Promise<ApplyResult>;
}
