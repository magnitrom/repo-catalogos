# Contrato de la API · Catálogo de Productos UPC

Para el equipo de Front. Describe lo que la API expone y cómo se usa desde el navegador. Cuando la
API esté en ejecución, el contrato vivo está en `http://localhost:3000/docs` (OpenAPI); ante
diferencia, manda OpenAPI y este archivo se corrige.

Versión 1.1 · 2026-12-09 · Estado: acordado, pendiente de implementación.

Cambios en 1.1: `GET /users` y el permiso `users:read` para el listado de usuarios del
administrador ([ADR-018](adr/ADR-018-listado-de-usuarios.md)).

## 1. Generalidades

| Tema         | Regla                                                                           |
| ------------ | ------------------------------------------------------------------------------- |
| URL base     | `http://localhost:3000` (variable `NEXT_PUBLIC_API_URL` en el Front)            |
| Formato      | JSON UTF-8 en entrada y salida. `Content-Type: application/json` en escrituras  |
| Campos       | camelCase                                                                       |
| Fechas       | UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ`, por ejemplo `2026-01-15T14:30:00Z`         |
| UPC          | Texto de exactamente 12 dígitos, con ceros iniciales (`"010433218194"`)         |
| CORS         | Solo el origen `http://localhost:3001`, con credenciales                        |
| Petición     | Todo `fetch` lleva `credentials: 'include'` para que viajen las cookies         |
| Trazabilidad | Toda respuesta de error trae `requestId`; mostrarlo al usuario junto al mensaje |

## 2. Autenticación

La API autentica con cookies `httpOnly`; el Front nunca lee ni guarda un token.

| Cookie          | Dura       | Path            | Para qué                                          |
| --------------- | ---------- | --------------- | ------------------------------------------------- |
| `access_token`  | 15 minutos | `/`             | Autentica cada petición                           |
| `refresh_token` | 7 días     | `/auth/refresh` | Obtiene un `access_token` nuevo. Rota en cada uso |

Ambas: `HttpOnly`, `SameSite=Strict`, `Secure` fuera de local. Clientes sin cookies (curl, Postman)
pueden usar `Authorization: Bearer <accessToken>`; en el navegador no hace falta.

### Flujo recomendado en el Front

1. **Login:** `POST /auth/login`. Guardar en memoria `user` de la respuesta (rol y permisos) para
   mostrar u ocultar controles.
2. **Recarga de página:** `GET /auth/me`. Si responde 200, la sesión sigue; si 401, ir al login.
3. **Cualquier 401 durante la sesión:** llamar una vez a `POST /auth/refresh` y reintentar la
   petición original. Si el refresh también responde 401, borrar el estado local e ir al login con el mensaje «La sesión expiró». **Un solo refresh en vuelo:** si varias peticiones reciben 401 a la vez (varias pestañas o llamadas paralelas), el cliente hace una única llamada a `/auth/refresh` y las demás esperan su resultado. El refresh token rota en cada uso; usar el anterior cierra la sesión.
4. **Logout:** `POST /auth/logout`, borrar el estado local, ir al login.

Los permisos los decide la API en cada petición leyendo la base de datos: el Front solo los usa para
la interfaz. Un 403 siempre se muestra.

## 3. Roles y permisos

| Permiso                | admin | manager |
| ---------------------- | ----- | ------- |
| `products:read`        | Sí    | Sí      |
| `products:create`      | Sí    |         |
| `products:update`      | Sí    |         |
| `products:delete`      | Sí    |         |
| `catalog:read`         | Sí    | Sí      |
| `users:read`           | Sí    |         |
| `users:reset-password` | Sí    |         |

## 4. Errores

Un solo formato para todo error:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "El campo upcCode debe tener exactamente 12 dígitos",
  "requestId": "4f0c2a1e-9b5d-4a6f-8c3e-2d7b1a9f0e11",
  "details": [{ "field": "upcCode", "message": "debe tener exactamente 12 dígitos" }]
}
```

| Código | Cuándo                                                                                                       | `details`                   |
| ------ | ------------------------------------------------------------------------------------------------------------ | --------------------------- |
| 400    | Campo obligatorio ausente, formato inválido, campo desconocido, subcategoría que no pertenece a la categoría | Lista `{ field, message }`  |
| 401    | Sin sesión, token inválido o vencido, login fallido                                                          | —                           |
| 403    | Sin el permiso requerido                                                                                     | —                           |
| 404    | Producto, categoría, subcategoría o usuario inexistente                                                      | —                           |
| 409    | `upcCode` ya existe en otro producto                                                                         | `[{ field: "upcCode", … }]` |
| 503    | Base de datos no disponible (`/health`)                                                                      | —                           |
| 500    | Error inesperado; el detalle queda en el log por `requestId`                                                 | —                           |

Mensajes de 401 que el Front puede mostrar tal cual: «Usuario o contraseña incorrectos», «Inicia
sesión para continuar», «La sesión expiró. Inicia sesión de nuevo».

## 5. Endpoints

| Método | Ruta                                      | Permiso                | Respuesta           |
| ------ | ----------------------------------------- | ---------------------- | ------------------- |
| POST   | `/auth/login`                             | —                      | 200 `Session`       |
| POST   | `/auth/refresh`                           | cookie `refresh_token` | 200 `Session`       |
| POST   | `/auth/logout`                            | sesión                 | 204                 |
| GET    | `/auth/me`                                | sesión                 | 200 `User`          |
| POST   | `/auth/users/:username/reset-password`    | `users:reset-password` | 200 `TempPassword`  |
| GET    | `/users`                                  | `users:read`           | 200 `UserSummary[]` |
| GET    | `/categories`                             | `catalog:read`         | 200 `Category[]`    |
| GET    | `/categories/:categoryCode/subcategories` | `catalog:read`         | 200 `SubCategory[]` |
| GET    | `/products`                               | `products:read`        | 200 `Product[]`     |
| GET    | `/products/:id`                           | `products:read`        | 200 `Product`       |
| POST   | `/products`                               | `products:create`      | 201 `Product`       |
| PUT    | `/products/:id`                           | `products:update`      | 200 `Product`       |
| PATCH  | `/products/:id`                           | `products:update`      | 200 `Product`       |
| DELETE | `/products/:id`                           | `products:delete`      | 204                 |
| GET    | `/health`                                 | —                      | 200 / 503 `Health`  |

No existen `GET /auth/login`, `GET /products/:id/delete` ni `POST /load` (ver `docs/adr/`).

### 5.1 Auth

**POST /auth/login**

```json
{ "username": "admin@prueba.local", "password": "Admin123!" }
```

Ambos campos obligatorios (400 si falta uno). Respuesta 200 con `Set-Cookie` de las dos cookies y:

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs…",
  "user": {
    "id": 1,
    "username": "admin@prueba.local",
    "role": "admin",
    "permissions": [
      "products:read",
      "products:create",
      "products:update",
      "products:delete",
      "catalog:read",
      "users:read",
      "users:reset-password"
    ]
  }
}
```

`accessToken` solo sirve a clientes sin cookies; el Front lo ignora.

**POST /auth/refresh** · sin cuerpo. Usa la cookie `refresh_token`. Responde igual que el login
con cookies nuevas; la cookie de refresh anterior deja de valer. 401 si no hay cookie, venció o ya
se usó.

**POST /auth/logout** · sin cuerpo. Revoca el refresh token, borra las dos cookies, 204.

**GET /auth/me** → `User` (el mismo objeto `user` del login, leído de la base en ese momento).

**POST /auth/users/:username/reset-password** · sin cuerpo. Solo admin. 404 si el usuario no
existe. Responde una sola vez:

```json
{ "username": "manager@prueba.local", "temporaryPassword": "x7Gq-2mLp-9ZtR-4kHw" }
```

**GET /users** · solo con `users:read`. Lista ordenada por `username`; nunca incluye el hash de
la contraseña ni datos de sesión. Sin paginación.

```json
[
  {
    "id": 1,
    "username": "admin@prueba.local",
    "role": "admin",
    "permissions": ["products:read", "products:create", "…"],
    "createdAt": "2026-12-09T18:02:00Z"
  },
  {
    "id": 2,
    "username": "manager@prueba.local",
    "role": "manager",
    "permissions": ["products:read", "catalog:read"],
    "createdAt": "2026-12-09T18:02:00Z"
  }
]
```

### 5.2 Catálogo (solo lectura)

**GET /categories**

```json
[
  { "code": "BEB", "name": "BEB" },
  { "code": "LAC", "name": "LAC" }
]
```

**GET /categories/:categoryCode/subcategories** · 404 si la categoría no existe.

```json
[{ "code": "BEB-AGU", "name": "BEB-AGU", "categoryCode": "BEB" }]
```

El nombre es igual al código porque el origen no trae nombres. Ordenados por código.

### 5.3 Productos

Objeto `Product`:

```json
{
  "id": 9,
  "upcDescription": "Jugo de Naranja 1L Pack 6",
  "upcCode": "731135748917",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-JUG",
  "dateAdded": "2025-11-07T14:51:29Z",
  "updatedDate": "2026-02-10T20:23:29Z",
  "addedBy": "mrivera",
  "modifiedBy": "jlopez"
}
```

`upcDescription` puede ser `null`. Los cuatro campos de auditoría son de solo lectura: los fija la
API con su reloj y el usuario de la sesión; si el Front los envía, responde 400 por campo
desconocido.

**GET /products** → `Product[]` completo, ordenado por `id`. Sin paginación.

**POST /products**

```json
{
  "upcDescription": "Agua Mineral 1.5L",
  "upcCode": "010433218194",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-AGU"
}
```

| Campo             | Regla                                                              | Error     |
| ----------------- | ------------------------------------------------------------------ | --------- |
| `upcCode`         | Obligatorio, exactamente 12 dígitos, único                         | 400 / 409 |
| `categoryCode`    | Obligatorio, categoría existente                                   | 400 / 404 |
| `subCategoryCode` | Obligatorio, subcategoría existente y perteneciente a la categoría | 400 / 404 |
| `upcDescription`  | Opcional, texto de hasta 200 caracteres, `null` si no viene        | 400       |

Respuesta 201 con el `Product` creado.

**PUT /products/:id** · mismo cuerpo que POST con los cuatro campos; `upcDescription` puede ser
`null`. Reemplaza los cuatro.

**PATCH /products/:id** · cualquier subconjunto de los cuatro campos; lo que no viene no cambia.
Cambiar `upcCode` a uno que ya tiene otro producto: 409.

**DELETE /products/:id** → 204. Borrado definitivo.

### 5.4 Salud

**GET /health**

```json
{ "status": "ok", "api": "ok", "database": "ok" }
```

503 con `"status": "error"` y `"database": "error"` si la base no responde.

## 6. Esquemas para `lib/contracts/`

```ts
type Role = 'admin' | 'manager';
type Permission =
  | 'products:read'
  | 'products:create'
  | 'products:update'
  | 'products:delete'
  | 'catalog:read'
  | 'users:read'
  | 'users:reset-password';

interface User {
  id: number;
  username: string;
  role: Role;
  permissions: Permission[];
}
interface Session {
  accessToken: string;
  user: User;
}
interface UserSummary {
  id: number;
  username: string;
  role: Role;
  permissions: Permission[];
  createdAt: string; // ISO UTC
}
interface TempPassword {
  username: string;
  temporaryPassword: string;
}
interface Category {
  code: string;
  name: string;
}
interface SubCategory {
  code: string;
  name: string;
  categoryCode: string;
}
interface Product {
  id: number;
  upcDescription: string | null;
  upcCode: string; // /^\d{12}$/
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string; // ISO UTC
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}
interface ProductInput {
  // POST y PUT
  upcDescription?: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
}
type ProductPatch = Partial<ProductInput>;
interface ApiError {
  statusCode: number;
  error: string;
  message: string;
  requestId: string;
  details?: { field: string; message: string }[];
}
interface Health {
  status: 'ok' | 'error';
  api: 'ok';
  database: 'ok' | 'error';
}
```

## 7. Datos de prueba

| Usuario                | Contraseña    | Rol     |
| ---------------------- | ------------- | ------- |
| `admin@prueba.local`   | `Admin123!`   | admin   |
| `manager@prueba.local` | `Manager123!` | manager |

Categorías tras la carga: `BEB`, `LAC`, `SNK`, `LIM`, `PAN`. Subcategorías: `BEB-AGU`, `BEB-ENE`,
`BEB-GAS`, `BEB-JUG`, `LAC-LEC`, `LAC-QUE`, `LAC-YOG`, `SNK-DUL`, `SNK-GAL`, `SNK-NUE`, `SNK-PAP`,
`LIM-DES`, `LIM-DET`, `LIM-PAP`, `PAN-DUL`, `PAN-MOL`, `PAN-TOR`. 111 productos cargados de 120 filas.
