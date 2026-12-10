import type { CatalogRow } from '../domain/import-policy';
import type { LoadSummary, ReportRow } from './load-report.port';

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

/** Cierre de una carga del histórico: su resumen y el detalle fila por fila. */
export interface ImportCompletion {
  finishedAt: Date;
  summary: Omit<LoadSummary, 'reportPath'>;
  rows: ReportRow[];
}

/** La carga del histórico que se cierra en la misma transacción que los productos. */
export interface ImportRecord {
  importId: number;
  /** Arma el cierre con lo que se insertó; se llama dentro de la transacción. */
  complete(result: ApplyResult): ImportCompletion;
}

/**
 * Persiste la carga en una sola transacción, junto con el cierre de la carga en el histórico. Solo
 * inserta lo que falta por clave natural (código, UPC, usuario): nunca modifica ni borra lo
 * existente.
 */
export interface LoadRepository {
  apply(data: LoadData, record: ImportRecord): Promise<ApplyResult>;
}
