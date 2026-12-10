/**
 * Tipos del contrato de la API, copiados de `be-catalogos-productos/docs/CONTRACT.md` (versión 1.1).
 * El Front no inventa campos: si el contrato cambia, se cambia aquí primero.
 */

export type Role = 'admin' | 'manager';

export type Permission =
  | 'products:read'
  | 'products:create'
  | 'products:update'
  | 'products:delete'
  | 'catalog:read'
  | 'users:read'
  | 'users:reset-password';

export interface User {
  id: number;
  username: string;
  role: Role;
  permissions: Permission[];
}

export interface UserSummary extends User {
  /** ISO 8601 UTC. */
  createdAt: string;
}

export interface TempPassword {
  username: string;
  temporaryPassword: string;
}

export interface Category {
  code: string;
  name: string;
}

export interface SubCategory {
  code: string;
  name: string;
  categoryCode: string;
}

export interface Product {
  id: number;
  upcDescription: string | null;
  /** Exactamente 12 dígitos, con ceros iniciales. */
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  /** ISO 8601 UTC. */
  dateAdded: string;
  /** ISO 8601 UTC. */
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** Cuerpo de POST y PUT. La auditoría la fija el servidor (ADR-014). */
export interface ProductInput {
  upcDescription?: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
}

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  requestId: string;
  details?: { field: string; message: string }[];
}
