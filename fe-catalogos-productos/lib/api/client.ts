/**
 * Cliente único de la API. Las pantallas y hooks solo usan estas funciones; ninguna otra parte del
 * Front llama a `fetch`.
 *
 * Mientras la API no exponga sus endpoints, cada función responde con datos de maquetación (D-10)
 * con la misma firma y los mismos errores del contrato (401, 403, 404, 409). Para conectar la API
 * real solo se reemplaza el cuerpo de estas funciones por `request(...)` con
 * `credentials: 'include'`.
 */
import type {
  Category,
  Permission,
  Product,
  ProductInput,
  SubCategory,
  TempPassword,
  User,
  UserSummary,
} from '@/lib/contracts/types';
import { ApiRequestError } from './errors';
import * as fx from './fixtures';

function fail(...args: Parameters<typeof fx.fixtureError>): never {
  throw new ApiRequestError(fx.fixtureError(...args));
}

/** Simula la autorización de la API: 401 sin sesión, 403 sin el permiso. */
function requirePermission(permission: Permission): User {
  const user = fx.readFixtureSession();
  if (!user) fail(401, 'Unauthorized', 'La sesión expiró. Inicia sesión de nuevo');
  if (!user.permissions.includes(permission)) {
    fail(403, 'Forbidden', 'No tienes permiso para esta acción');
  }
  return user;
}

// ---------- Auth ----------

/** `POST /auth/login`. La API deja la sesión en cookies httpOnly; el Front solo recibe el usuario. */
export async function login(username: string, password: string): Promise<User> {
  await fx.fixtureDelay(400);
  const user = fx.findAccount(username.trim(), password);
  if (!user) fail(401, 'Unauthorized', 'Usuario o contraseña incorrectos');
  fx.saveFixtureSession(user);
  return user;
}

/** `POST /auth/logout`. */
export async function logout(): Promise<void> {
  await fx.fixtureDelay(150);
  fx.saveFixtureSession(null);
}

/** `GET /auth/me`. Reconstruye la sesión al recargar; 401 si no hay sesión. */
export async function me(): Promise<User> {
  await fx.fixtureDelay(150);
  const user = fx.readFixtureSession();
  if (!user) fail(401, 'Unauthorized', 'Inicia sesión para continuar');
  return user;
}

/** `POST /auth/users/:username/reset-password`. La contraseña temporal se muestra una sola vez. */
export async function resetPassword(username: string): Promise<TempPassword> {
  requirePermission('users:reset-password');
  await fx.fixtureDelay(500);
  if (!fx.userExists(username)) fail(404, 'Not Found', 'El usuario no existe');
  const chunk = () => Math.random().toString(36).slice(2, 6);
  return { username, temporaryPassword: `${chunk()}-${chunk()}-${chunk()}-${chunk()}` };
}

/** `GET /users` (ADR-018). */
export async function getUsers(): Promise<UserSummary[]> {
  requirePermission('users:read');
  await fx.fixtureDelay();
  return fx.listUsers();
}

// ---------- Catálogo ----------

/** `GET /categories`. */
export async function getCategories(): Promise<Category[]> {
  requirePermission('catalog:read');
  await fx.fixtureDelay();
  return fx.listCategories();
}

/** `GET /categories/:categoryCode/subcategories`. */
export async function getSubcategories(categoryCode: string): Promise<SubCategory[]> {
  requirePermission('catalog:read');
  await fx.fixtureDelay(150);
  const list = fx.listSubcategories(categoryCode);
  if (list.length === 0) fail(404, 'Not Found', `La categoría ${categoryCode} no existe`);
  return list;
}

// ---------- Productos ----------

/** `GET /products`. */
export async function getProducts(): Promise<Product[]> {
  requirePermission('products:read');
  await fx.fixtureDelay();
  return fx.getProducts();
}

/** `GET /products/:id`. */
export async function getProduct(id: number): Promise<Product> {
  requirePermission('products:read');
  await fx.fixtureDelay(150);
  const product = fx.getProducts().find((p) => p.id === id);
  if (!product) fail(404, 'Not Found', `El producto ${id} no existe`);
  return product;
}

function checkInput(input: ProductInput, ignoreId?: number): void {
  if (!input.subCategoryCode.startsWith(`${input.categoryCode}-`)) {
    fail(400, 'Bad Request', 'La subcategoría no pertenece a la categoría', [
      { field: 'subCategoryCode', message: 'no pertenece a la categoría elegida' },
    ]);
  }
  const taken = fx.getProducts().some((p) => p.upcCode === input.upcCode && p.id !== ignoreId);
  if (taken) {
    fail(409, 'Conflict', 'El código UPC ya existe', [
      {
        field: 'upcCode',
        message: 'El código UPC ya existe. Usa otro código o revisa el producto existente.',
      },
    ]);
  }
}

/** `POST /products`. La auditoría la fija el servidor (ADR-014). */
export async function createProduct(input: ProductInput): Promise<Product> {
  const user = requirePermission('products:create');
  await fx.fixtureDelay(500);
  checkInput(input);
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const all = fx.getProducts();
  const product: Product = {
    id: Math.max(0, ...all.map((p) => p.id)) + 1,
    upcDescription: input.upcDescription ?? null,
    upcCode: input.upcCode,
    categoryCode: input.categoryCode,
    subCategoryCode: input.subCategoryCode,
    dateAdded: now,
    updatedDate: now,
    addedBy: user.username,
    modifiedBy: user.username,
  };
  fx.setProducts([...all, product]);
  return product;
}

/** `PUT /products/:id`. */
export async function updateProduct(id: number, input: ProductInput): Promise<Product> {
  const user = requirePermission('products:update');
  await fx.fixtureDelay(500);
  const all = fx.getProducts();
  const current = all.find((p) => p.id === id);
  if (!current) fail(404, 'Not Found', `El producto ${id} no existe`);
  checkInput(input, id);
  const updated: Product = {
    ...current,
    upcDescription: input.upcDescription ?? null,
    upcCode: input.upcCode,
    categoryCode: input.categoryCode,
    subCategoryCode: input.subCategoryCode,
    updatedDate: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    modifiedBy: user.username,
  };
  fx.setProducts(all.map((p) => (p.id === id ? updated : p)));
  return updated;
}

/** `DELETE /products/:id` (ADR-010). Borrado físico. */
export async function deleteProduct(id: number): Promise<void> {
  requirePermission('products:delete');
  await fx.fixtureDelay(400);
  const all = fx.getProducts();
  if (!all.some((p) => p.id === id)) fail(404, 'Not Found', `El producto ${id} no existe`);
  fx.setProducts(all.filter((p) => p.id !== id));
}
