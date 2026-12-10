/**
 * Datos de maquetación (D-10). Simulan las respuestas del contrato mientras la API no expone sus
 * endpoints. Se borra este archivo al conectar la API real; nada fuera de `lib/api` lo importa.
 */
import type {
  ApiErrorBody,
  Category,
  Permission,
  Product,
  SubCategory,
  User,
  UserSummary,
} from '@/lib/contracts/types';
import { PRODUCTS_SEED } from './fixtures-data';

const ADMIN_PERMISSIONS: Permission[] = [
  'products:read',
  'products:create',
  'products:update',
  'products:delete',
  'catalog:read',
  'users:read',
  'users:reset-password',
];
const MANAGER_PERMISSIONS: Permission[] = ['products:read', 'catalog:read'];

/** Credenciales de prueba del enunciado; la API real las valida con hash (ADR-006). */
const ACCOUNTS: { password: string; user: UserSummary }[] = [
  {
    password: 'Admin123!',
    user: {
      id: 1,
      username: 'admin@prueba.local',
      role: 'admin',
      permissions: ADMIN_PERMISSIONS,
      createdAt: '2026-12-09T18:02:00Z',
    },
  },
  {
    password: 'Manager123!',
    user: {
      id: 2,
      username: 'manager@prueba.local',
      role: 'manager',
      permissions: MANAGER_PERMISSIONS,
      createdAt: '2026-12-09T18:02:00Z',
    },
  },
];

let products: Product[] = PRODUCTS_SEED.map((p) => ({ ...p }));

/** Simula la cookie de sesión de la API; solo existe mientras dure la maquetación. */
const SESSION_KEY = 'catalogo-upc.fixture-session';

export const fixtureDelay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export function fixtureError(
  statusCode: number,
  error: string,
  message: string,
  details?: ApiErrorBody['details'],
): ApiErrorBody {
  return { statusCode, error, message, requestId: crypto.randomUUID(), details };
}

/** El usuario de la sesión no lleva la fecha de alta, como en el contrato. */
function toUser({ id, username, role, permissions }: UserSummary): User {
  return { id, username, role, permissions };
}

export function findAccount(username: string, password: string): User | undefined {
  const account = ACCOUNTS.find((a) => a.user.username === username && a.password === password);
  return account && toUser(account.user);
}

export function saveFixtureSession(user: User | null): void {
  if (user) window.sessionStorage.setItem(SESSION_KEY, user.username);
  else window.sessionStorage.removeItem(SESSION_KEY);
}

export function readFixtureSession(): User | undefined {
  const username = window.sessionStorage.getItem(SESSION_KEY);
  const account = ACCOUNTS.find((a) => a.user.username === username);
  return account && toUser(account.user);
}

export function listUsers(): UserSummary[] {
  return ACCOUNTS.map((a) => a.user).sort((a, b) => a.username.localeCompare(b.username));
}

export function userExists(username: string): boolean {
  return ACCOUNTS.some((a) => a.user.username === username);
}

export function listCategories(): Category[] {
  const codes = [...new Set(products.map((p) => p.categoryCode))].sort();
  return codes.map((code) => ({ code, name: code }));
}

export function listSubcategories(categoryCode: string): SubCategory[] {
  const codes = [
    ...new Set(
      products.filter((p) => p.categoryCode === categoryCode).map((p) => p.subCategoryCode),
    ),
  ].sort();
  return codes.map((code) => ({ code, name: code, categoryCode }));
}

export function getProducts(): Product[] {
  return products.map((p) => ({ ...p }));
}

export function setProducts(next: Product[]): void {
  products = next;
}
