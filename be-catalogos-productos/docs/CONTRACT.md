# Contrato de la API · Catálogo de Productos UPC

Para el equipo de Front. Describe lo que la API expone y cómo se usa desde el navegador. Cuando la
API esté en ejecución, el contrato vivo está en `http://localhost:3000/docs` (OpenAPI); ante
diferencia, manda OpenAPI y este archivo se corrige.

Versión 1.4 · 2026-12-10 · Estado: autenticación, usuarios y roles (HU-03), catálogo y productos
(HU-02) implementados; búsqueda, filtros, orden y paginado en los listados; carga masiva por la web.

Cambios desde 1.3: carga masiva por la web en `/imports` (5.7, SOL-002, ADR-023) con los permisos
`imports:create` e `imports:read`, exclusivos de admin. Diferencias con SOL-002: 409 si ya hay una
carga en proceso; un archivo que no es UTF-8 es 400 al subirlo (no una carga `failed`); las cargas
de consola figuran con `uploadedBy: "consola"`; `usersInserted` son los usuarios de prueba que
siembra la carga (casi siempre `[]`), no usuarios de auditoría.

Cambios desde 1.2: `GET /products` y `GET /users` responden un sobre `Page<T>` en lugar de un
arreglo y aceptan búsqueda, filtros, orden y paginado (5.6); `GET /categories` y
`GET /categories/:categoryCode/subcategories` agregan `productCount`. Para el Front: la búsqueda, el
orden y los conteos que la maqueta calcula en memoria pasan a la API.

Cambios desde 1.1: el UPC no se edita (ADR-021): en PUT y PATCH solo se acepta igual al actual y el
409 queda solo en POST; categoría o subcategoría inexistente en el cuerpo → 400 (no 404); la API
quita espacios y pasa los códigos a mayúsculas; PATCH `{}` y `null` en PATCH; `:id` inválido → 400;
mensajes de 404 y 409; ediciones concurrentes: gana el último que guarda.

Cambios desde 1.0: la cookie de access dura lo que la sesión; logout es público y revoca la sesión;
contraseña temporal con cambio obligatorio (`mustChangePassword`, `POST /auth/change-password`,
403); límite de intentos (429); administración de usuarios, roles y permisos (5.5); header
`x-request-id`.

## 1. Generalidades

| Tema         | Regla                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------- |
| URL base     | `http://localhost:3000` (variable `NEXT_PUBLIC_API_URL` en el Front)                     |
| Formato      | JSON UTF-8 en entrada y salida. `Content-Type: application/json` en escrituras           |
| Campos       | camelCase                                                                                |
| Fechas       | UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ`, por ejemplo `2026-01-15T14:30:00Z`                  |
| UPC          | Texto de exactamente 12 dígitos, con ceros iniciales (`"010433218194"`)                  |
| CORS         | Solo el origen `http://localhost:3001`, con credenciales                                 |
| Petición     | Todo `fetch` lleva `credentials: 'include'` para que viajen las cookies                  |
| Trazabilidad | Toda respuesta de error trae `requestId`; mostrarlo al usuario junto al mensaje          |
| Request id   | Toda respuesta trae el header `x-request-id`; si la petición envía un UUID, se reutiliza |

## 2. Autenticación

La API autentica con cookies `httpOnly`; el Front nunca lee ni guarda un token.

| Cookie          | Dura                                                                        | Path            | Para qué                                          |
| --------------- | --------------------------------------------------------------------------- | --------------- | ------------------------------------------------- |
| `access_token`  | Lo que la sesión (hasta 7 días); el token de adentro vence a los 15 minutos | `/`             | Autentica cada petición                           |
| `refresh_token` | Lo que la sesión (hasta 7 días)                                             | `/auth/refresh` | Obtiene un `access_token` nuevo. Rota en cada uso |

La sesión dura 7 días desde el login aunque se use a diario: el refresh renueva el access, no
extiende la sesión. A los 7 días hay que iniciar sesión otra vez.

Ambas: `HttpOnly`, `SameSite=Strict`, `Secure` fuera de local. Clientes sin cookies (curl, Postman)
pueden usar `Authorization: Bearer <accessToken>`; en el navegador no hace falta.

### Flujo recomendado en el Front

1. **Login:** `POST /auth/login`. Guardar en memoria `user` de la respuesta (rol y permisos) para
   mostrar u ocultar controles. Si `user.mustChangePassword` es `true`, llevar a la pantalla de
   cambio de contraseña: hasta cambiarla, la API solo responde `/auth/me`, `/auth/refresh`,
   `/auth/logout` y `/auth/change-password`; el resto da 403 «Debes cambiar tu contraseña temporal
   antes de continuar».
2. **Recarga de página:** `GET /auth/me`. Si responde 200, la sesión sigue; si 401, aplicar el paso
   3 (refresh y reintento). Solo si el refresh falla, ir al login: tras 15 minutos sin uso el token
   de adentro venció, pero la sesión sigue viva.
3. **Cualquier 401 durante la sesión:** llamar una vez a `POST /auth/refresh` y reintentar la
   petición original. Si el refresh responde 401, reintentar una vez la petición original: otra pestaña pudo haber renovado la sesión al mismo tiempo y las cookies ya son las nuevas. Si ese reintento también da 401, borrar el estado local e ir al login con el mensaje «La sesión expiró». **Un solo refresh en vuelo:** dentro de una pestaña, si varias peticiones reciben 401 a la vez, el cliente hace una única llamada a `/auth/refresh` y las demás esperan su resultado. El refresh token rota en cada uso; usar el anterior hasta 10 segundos después solo responde 401 (otra pestaña que renovó a la vez); más tarde, cierra la sesión.
4. **Logout:** `POST /auth/logout`, borrar el estado local, ir al login. No exige sesión vigente:
   revoca la sesión aunque el access haya vencido.
5. **429:** login y refresh admiten 5 intentos por minuto por IP; mostrar el mensaje y esperar.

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
| `users:reset-password` | Sí    |         |
| `users:read`           | Sí    |         |
| `users:manage`         | Sí    |         |
| `roles:read`           | Sí    |         |
| `roles:manage`         | Sí    |         |
| `imports:read`         | Sí    |         |
| `imports:create`       | Sí    |         |

`admin` y `manager` son roles del sistema: no se editan ni se eliminan, y `admin` tiene siempre todos
los permisos. Se pueden crear roles propios (5.5) con cualquier permiso salvo `users:manage`,
`roles:manage`, `users:reset-password`, `imports:read` e `imports:create`, que son exclusivos de
`admin`. El rol de un usuario es el
código de su rol (texto), no solo `admin` o `manager`.

## 4. Errores

Un solo formato para todo error:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "La solicitud tiene datos inválidos",
  "requestId": "4f0c2a1e-9b5d-4a6f-8c3e-2d7b1a9f0e11",
  "details": [
    {
      "field": "upcCode",
      "message": "debe ser texto de exactamente 12 dígitos; se conservan los ceros a la izquierda"
    }
  ]
}
```

| Código | Cuándo                                                                                                                                  | `details`                   |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| 400    | Campo obligatorio ausente, formato inválido, campo desconocido, `:id` que no es un entero positivo                                      | Lista `{ field, message }`  |
| 400    | Parámetro de listado desconocido o inválido (`page`, `pageSize`, `q`, `sort`, `order`, filtros; 5.6)                                    | Lista `{ field, message }`  |
| 400    | Categoría o subcategoría inexistente en el cuerpo, subcategoría de otra categoría, UPC distinto al actual al editar (ADR-021)           | `[{ field, message }]`      |
| 400    | Contraseña actual incorrecta, nueva fuera de política o igual a la actual                                                               | —                           |
| 400    | Restablecer, desactivarse o cambiarse el rol a uno mismo; rol del sistema; permiso desconocido o de admin; rol inexistente en el cuerpo | —                           |
| 401    | Sin sesión, token inválido o vencido, login fallido, usuario desactivado                                                                | —                           |
| 403    | Sin el permiso requerido, o contraseña temporal pendiente de cambio                                                                     | —                           |
| 404    | Producto, categoría, usuario o rol inexistente en la ruta                                                                               | —                           |
| 409    | `upcCode` ya existe en otro producto (solo en `POST /products`)                                                                         | `[{ field: "upcCode", … }]` |
| 409    | Usuario o rol ya existente, rol con usuarios, dejaría sin administradores activos                                                       | —                           |
| 429    | Más de 5 intentos por minuto de login o refresh desde la misma IP                                                                       | —                           |
| 503    | Base de datos no disponible (`/health`)                                                                                                 | —                           |
| 500    | Error inesperado; el detalle queda en el log por `requestId`                                                                            | —                           |

Un texto con el carácter nulo (`\u0000`) en el cuerpo, la query o la ruta responde 400 con
`details` en ese campo y el mensaje «contiene un carácter no permitido». `details` no repite un
mismo par `{ field, message }`.

Mensajes de 401 que el Front puede mostrar tal cual: «Usuario o contraseña incorrectos», «Inicia
sesión para continuar», «La sesión expiró. Inicia sesión de nuevo». De 403: «No tienes permiso para
esta acción», «Debes cambiar tu contraseña temporal antes de continuar». De 429: «Demasiados
intentos. Espera un minuto e inténtalo de nuevo».

Mensajes de productos y catálogo: 404 «El producto no existe», «La categoría no existe»; 409 «El
código UPC ya existe»; 400 «La categoría indicada no existe», «La subcategoría indicada no existe»,
«La subcategoría no pertenece a la categoría indicada», «El código UPC no se puede modificar; elimina
el producto y créalo de nuevo». En los 400 y 409 de productos, `details` nombra el campo que el Front
debe marcar.

## 5. Endpoints

| Método | Ruta                                      | Permiso                | Respuesta               |
| ------ | ----------------------------------------- | ---------------------- | ----------------------- |
| POST   | `/auth/login`                             | —                      | 200 `Session`           |
| POST   | `/auth/refresh`                           | cookie `refresh_token` | 200 `Session`           |
| POST   | `/auth/logout`                            | — (público)            | 204                     |
| GET    | `/auth/me`                                | sesión                 | 200 `User`              |
| POST   | `/auth/change-password`                   | sesión                 | 204                     |
| POST   | `/auth/users/:username/reset-password`    | `users:reset-password` | 200 `TempPassword`      |
| GET    | `/permissions`                            | `roles:read`           | 200 `PermissionInfo[]`  |
| GET    | `/roles`                                  | `roles:read`           | 200 `RoleInfo[]`        |
| GET    | `/roles/:code`                            | `roles:read`           | 200 `RoleInfo`          |
| POST   | `/roles`                                  | `roles:manage`         | 201 `RoleInfo`          |
| PUT    | `/roles/:code`                            | `roles:manage`         | 200 `RoleInfo`          |
| DELETE | `/roles/:code`                            | `roles:manage`         | 204                     |
| GET    | `/users`                                  | `users:read`           | 200 `Page<ManagedUser>` |
| GET    | `/users/:username`                        | `users:read`           | 200 `ManagedUser`       |
| POST   | `/users`                                  | `users:manage`         | 201 `CreatedUser`       |
| PATCH  | `/users/:username`                        | `users:manage`         | 200 `ManagedUser`       |
| GET    | `/categories`                             | `catalog:read`         | 200 `Category[]`        |
| GET    | `/categories/:categoryCode/subcategories` | `catalog:read`         | 200 `SubCategory[]`     |
| GET    | `/products`                               | `products:read`        | 200 `Page<Product>`     |
| GET    | `/products/:id`                           | `products:read`        | 200 `Product`           |
| POST   | `/products`                               | `products:create`      | 201 `Product`           |
| PUT    | `/products/:id`                           | `products:update`      | 200 `Product`           |
| PATCH  | `/products/:id`                           | `products:update`      | 200 `Product`           |
| DELETE | `/products/:id`                           | `products:delete`      | 204                     |
| POST   | `/imports` (multipart)                    | `imports:create`       | 202 `ImportBatch`       |
| GET    | `/imports`                                | `imports:read`         | 200 `Page<ImportBatch>` |
| GET    | `/imports/:id`                            | `imports:read`         | 200 `ImportSummary`     |
| GET    | `/imports/:id/progress`                   | `imports:read`         | 200 `ImportProgress`    |
| GET    | `/imports/:id/rows`                       | `imports:read`         | 200 `Page<ImportRow>`   |
| GET    | `/imports/:id/report`                     | `imports:read`         | 200 reporte (adjunto)   |
| GET    | `/health`                                 | —                      | 200 / 503 `Health`      |

No existen `GET /auth/login`, `GET /products/:id/delete` ni `POST /load` (ver `docs/adr/`); la carga
inicial es `npm run db:load` y la carga por la web, `/imports` con sesión (ADR-023).

### 5.1 Auth

**POST /auth/login**

```json
{ "username": "admin@prueba.local", "password": "Admin123!" }
```

Ambos campos obligatorios (400 si falta uno o llega otro). El usuario se compara en minúsculas y
sin espacios. Usuario inexistente, desactivado o contraseña incorrecta: el mismo 401. Respuesta 200 con `Set-Cookie` de las dos cookies y:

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
      "users:reset-password",
      "users:read",
      "users:manage",
      "roles:read",
      "roles:manage"
    ],
    "mustChangePassword": false
  }
}
```

`accessToken` solo sirve a clientes sin cookies; el Front lo ignora.

**POST /auth/refresh** · sin cuerpo. Usa la cookie `refresh_token`. Responde igual que el login
con cookies nuevas; la cookie de refresh anterior deja de valer. 401 si no hay cookie, venció o ya
se usó; usar una que ya se usó cierra la sesión entera (alguien la copió).

**POST /auth/logout** · sin cuerpo y público. Si llega un access token con firma válida, aunque haya
vencido, revoca su sesión y sus refresh tokens. Siempre borra las dos cookies y responde 204.

**GET /auth/me** → `User` (el mismo objeto `user` del login, leído de la base en ese momento).

**POST /auth/change-password**

```json
{ "currentPassword": "x7Gq-2mLp-9ZtR-4kHw", "newPassword": "NuevaClave2026" }
```

Responde 204, apaga `mustChangePassword` y cierra las demás sesiones del usuario (la actual sigue).
Política de la nueva: de 8 a 72 caracteres, al menos una letra y un dígito, distinta de la actual.
Contraseña actual incorrecta o nueva inválida: 400 (no 401, la sesión sigue).

**POST /auth/users/:username/reset-password** · sin cuerpo. Solo admin. 404 si el usuario no
existe; 400 si es el propio usuario (usar `change-password`). Cierra todas las sesiones del usuario
y lo deja con `mustChangePassword: true`. Responde una sola vez:

```json
{ "username": "manager@prueba.local", "temporaryPassword": "x7Gq-2mLp-9ZtR-4kHw" }
```

Restablecer a un usuario desactivado no lo reactiva. La misma operación existe por consola para
soporte: `npm run user:reset-password -- <usuario>`.

### 5.2 Catálogo (solo lectura)

**GET /categories**

```json
[
  { "code": "BEB", "name": "BEB", "productCount": 38 },
  { "code": "LAC", "name": "LAC", "productCount": 28 }
]
```

**GET /categories/:categoryCode/subcategories** · el código se acepta con espacios o minúsculas
(`/categories/beb/subcategories`); 404 «La categoría no existe» si no existe.

```json
[{ "code": "BEB-AGU", "name": "BEB-AGU", "categoryCode": "BEB", "productCount": 10 }]
```

El nombre es igual al código porque el origen no trae nombres. Ordenados por código.

`productCount` cuenta todos los productos de la categoría o subcategoría, sin búsqueda ni filtros;
0 si no tiene. La categoría cuenta lo de sus subcategorías. El total del catálogo es la suma de las
categorías o el `total` de `GET /products`; los productos de una subcategoría salen de
`GET /products?subCategoryCode=BEB-AGU`.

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

**GET /products** → `Page<Product>`, 20 por página ordenados por `id` si no se indica otra cosa.
Parámetros (5.6):

| Parámetro         | Regla                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `q`               | La descripción contiene el texto sin distinguir mayúsculas ni tildes («azucar» encuentra     |
|                   | «Azúcar»), o el texto sin espacios son solo dígitos y el UPC los contiene («0104»)           |
| `categoryCode`    | Código exacto; se aceptan espacios y minúsculas (`beb`). Un código inexistente: página vacía |
| `subCategoryCode` | Igual que `categoryCode`                                                                     |
| `sort`            | `id`, `upcCode`, `upcDescription`, `categoryCode`, `subCategoryCode`, `dateAdded`,           |
|                   | `updatedDate`, `addedBy`, `modifiedBy`                                                       |

Los textos se ordenan en español («Á» junto a la «A», «Leche en Polvo» antes de «Leche Entera»),
como `localeCompare(…, 'es')`. `upcDescription` `null` va al final en `asc` y al principio en `desc`.

**POST /products**

```json
{
  "upcDescription": "Agua Mineral 1.5L",
  "upcCode": "010433218194",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-AGU"
}
```

| Campo             | Regla                                                                                    | Error     |
| ----------------- | ---------------------------------------------------------------------------------------- | --------- |
| `upcCode`         | Obligatorio, texto de exactamente 12 dígitos (un número JSON es 400), único              | 400 / 409 |
| `categoryCode`    | Obligatorio, categoría existente                                                         | 400       |
| `subCategoryCode` | Obligatorio, subcategoría existente y perteneciente a la categoría                       | 400       |
| `upcDescription`  | Opcional, texto de hasta 200 caracteres; vacía, solo espacios o ausente se guarda `null` | 400       |

La API quita los espacios alrededor de todos los textos y pasa `categoryCode` y `subCategoryCode` a
mayúsculas (`" beb "` → `"BEB"`). El UPC no se rellena ni se corrige: 11 dígitos es 400. Orden de
los chequeos: formato (400), producto inexistente (404), UPC distinto al actual y referencias (400),
UPC repetido (409).

Respuesta 201 con el `Product` creado.

**PUT /products/:id** · mismo cuerpo que POST con los cuatro campos. `upcCode` debe ser igual al
actual (ADR-021); `upcDescription` ausente o `null` queda `null`. Reemplaza descripción, categoría y
subcategoría y actualiza `updatedDate` y `modifiedBy`.

**PATCH /products/:id** · cualquier subconjunto de los cuatro campos; lo que no viene no cambia.
`null` borra `upcDescription` y es 400 en los otros tres. Si cambia solo la categoría, la
subcategoría actual debe pertenecer a la nueva. `upcCode`, si viene, debe ser igual al actual.
`PATCH {}` (o solo el mismo UPC) responde 200 con el producto sin tocar la auditoría.

`:id` que no es un entero positivo (`abc`, `1e3`, `0`, `-1`) o supera 2147483647 → 400 con
`details` en `id`.

Ediciones concurrentes: no hay control de versiones; gana el último que guarda.

**DELETE /products/:id** → 204. Borrado definitivo.

### 5.4 Salud

**GET /health**

```json
{ "status": "ok", "api": "ok", "database": "ok" }
```

503 con `"status": "error"` y `"database": "error"` si la base no responde.

### 5.5 Usuarios y roles

Solo `admin` tiene estos permisos. Los cambios de rol o de permisos aplican en la petición siguiente
del usuario afectado, sin cerrar su sesión.

**GET /permissions** → `PermissionInfo[]`, el catálogo fijo de permisos con su descripción.

**GET /roles** → `RoleInfo[]` ordenados por antigüedad:

```json
{
  "code": "lector",
  "name": "Lector",
  "permissions": ["products:read", "catalog:read"],
  "system": false,
  "userCount": 2
}
```

`system: true` marca `admin` y `manager`. `userCount` cuenta usuarios activos e inactivos.

**POST /roles** · `{ "code": "lector", "name": "Lector", "permissions": ["products:read"] }`. El
código es la clave y no cambia: empieza con una minúscula y usa minúsculas, dígitos y guiones (2 a 30
caracteres). Al menos un permiso. 409 si el código existe o es de un rol del sistema; 400 si un
permiso no existe o es exclusivo de admin.

**PUT /roles/:code** · `{ "name", "permissions" }`, reemplaza ambos. 400 si es un rol del sistema.

**DELETE /roles/:code** → 204. 400 si es un rol del sistema; 409 si tiene usuarios (también
inactivos: cambiarlos de rol antes).

**GET /users** → `Page<ManagedUser>`, 20 por página ordenados por antigüedad (`id`) si no se
indica otra cosa. Parámetros (5.6): `q` (el usuario contiene el texto, sin distinguir mayúsculas),
`role` (código exacto del rol; un rol inexistente da página vacía), `active` (`true` o `false`) y
`sort` (`id`, `username`, `role`, `active`, `createdAt`). **GET /users/:username** → `ManagedUser`.

```json
{
  "id": 3,
  "username": "ana@prueba.local",
  "role": "lector",
  "active": true,
  "mustChangePassword": true,
  "createdAt": "2026-12-09T12:00:00Z"
}
```

**POST /users** · `{ "username": "ana@prueba.local", "role": "lector" }`. `username` es un correo y
se guarda en minúsculas. La API genera una contraseña temporal con cambio obligatorio y la devuelve
una sola vez: `{ "user": ManagedUser, "temporaryPassword": "x7Gq-2mLp-9ZtR-4kHw" }`. 409 si el
usuario existe; 400 si el rol no existe.

**PATCH /users/:username** · `{ "role"?: string, "active"?: boolean }`. `active: false` desactiva la
cuenta y cierra todas sus sesiones: su próxima petición y su login responden 401. `active: true` la
reactiva sin tocar su contraseña. No hay borrado de usuarios. 400 sobre uno mismo o si el rol no
existe; 409 si dejaría sin administradores activos.

### 5.6 Listados: búsqueda, filtros, orden y paginado

`GET /products` y `GET /users` responden un sobre con la página y el total:

```json
{
  "items": [{ "id": 1, "upcCode": "010433218194", "…": "…" }],
  "total": 111,
  "page": 1,
  "pageSize": 20
}
```

`total` cuenta lo que cumple la búsqueda y los filtros, sin paginar: el número de páginas es
`Math.ceil(total / pageSize)`. Una página más allá de la última responde 200 con `items: []` y el
`total` real (pasa si se borra el último producto de la última página).

| Parámetro  | Regla                                                         | Por defecto |
| ---------- | ------------------------------------------------------------- | ----------- |
| `page`     | Entero de 1 a 2147483647, escrito solo con dígitos            | `1`         |
| `pageSize` | Entero de 1 a 100                                             | `20`        |
| `q`        | Texto de hasta 100 caracteres; vacío o solo espacios no busca | —           |
| `sort`     | Un campo ordenable del recurso                                | `id`        |
| `order`    | `asc` o `desc`                                                | `asc`       |

- Un parámetro vacío o de solo espacios se trata como ausente (`?active=&page=` es la primera
  página sin filtro): el «Todos» de un select puede enviarse vacío.
- Los filtros se combinan con `q` (y lógico): `GET /products?q=agua&categoryCode=BEB&page=2`.
- `%`, `_` y `\` en `q` se buscan literales, no son comodines.
- A igual valor del campo de orden, desempata el `id` en el mismo sentido: una fila no se repite ni
  se salta entre páginas.
- Parámetro desconocido o inválido (`page=0`, `page=1e3`, `pageSize=101`, `sort=password`,
  `order=up`, `active=si`) → 400 con `details` en ese parámetro.

### 5.7 Cargas (`/imports`)

La misma carga que `npm run db:load` (misma política, ADR-016 y ADR-017), por la web. Las cargas de
consola también figuran en el histórico con `source: "cli"`.

**`POST /imports`**, `multipart/form-data`:

| Parte     | Regla                                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------------------ |
| `file`    | `.csv` en UTF-8, separado por `,` o `;` (el que más aparece en el encabezado), hasta 5 MB y 20 000 filas de datos        |
| `mapping` | Opcional. JSON de campo → índice de columna (desde 0) o `null`. Ausente o vacío: el encabezado debe ser el de referencia |

- Campos: `sourceId`, `upcDescription`, `upcCode`, `categoryCode`, `subCategoryCode`, `dateAdded`,
  `updatedDate`, `addedBy`, `modifiedBy`. Obligatorios: `upcCode`, `subCategoryCode`, `dateAdded`,
  `updatedDate`, `addedBy` y `modifiedBy`. Un opcional sin columna entra vacío: `sourceId` y la
  descripción quedan nulos sin observación; la categoría se deduce de la subcategoría con
  observación.
- Una fila con otra cantidad de celdas que el encabezado se rechaza (`column_count`).
- **202** con la ficha (`ImportBatch`) en `processing`; la carga sigue en segundo plano. El Front
  consulta `/imports/:id/progress` hasta que `status` deja de ser `processing`.
- **400** con `details` en `file` (falta, no es `.csv`, vacío, solo encabezado, más de 20 000 filas,
  no es UTF-8, comillas sin cerrar, encabezado distinto sin mapeo) o en `mapping.<campo>` (falta un
  obligatorio, índice fuera del encabezado o repetido, campo desconocido); `mapping` si no es un
  objeto JSON. Nada se guarda.
- **413** si el archivo supera 5 MB. **409** si ya hay una carga en proceso.
- Una carga que no se puede guardar, o que quedó en proceso cuando la API se reinició, termina
  `failed` con `failure` y ninguna fila guardada.

**`GET /imports`**: sobre de 5.6. `q` busca en nombre de archivo y usuario; un número (con `#`
opcional) también la carga por id. `sort`: `startedAt`, `fileName`, `uploadedBy`, `totalRows`,
`rejected`. Sin `sort` ni `order`, de la más reciente a la más vieja.

**`GET /imports/:id`**: la ficha más `categories`, `subCategories`, `usersInserted`,
`rejectedByReason`, `mapping` (campo → nombre de la columna usada o `null`) y `headers`. 404 si no
existe.

**`GET /imports/:id/progress`**: `{ status, processedRows, totalRows }`. Mientras procesa sale de
memoria, sin tocar la base.

**`GET /imports/:id/rows`**: sobre de 5.6 más `outcome` (`issues`, por defecto, es todo menos
`accepted`; `all`; o un `ImportOutcome`). `q` busca en `sourceId` y en las celdas originales.
`sort`: `line` (por defecto), `sourceId`, `outcome` (por gravedad: `asc` de `accepted` a
`rejected`). Cada ítem tiene la forma de `ReportRow`.

**`GET /imports/:id/report`**: el JSON del reporte de consola más `fileName` y `mapping`, con
`Content-Disposition: attachment; filename="carga-<id>-reporte.json"`. 409 mientras procesa.

## 6. Esquemas para `lib/contracts/`

```ts
type SystemRole = 'admin' | 'manager';
type Permission =
  | 'products:read'
  | 'products:create'
  | 'products:update'
  | 'products:delete'
  | 'catalog:read'
  | 'users:reset-password'
  | 'users:read'
  | 'users:manage'
  | 'roles:read'
  | 'roles:manage'
  | 'imports:read'
  | 'imports:create';

interface User {
  id: number;
  username: string;
  role: string; // SystemRole o el código de un rol propio
  permissions: Permission[];
  mustChangePassword: boolean;
}
interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}
interface Session {
  accessToken: string;
  user: User;
}
interface TempPassword {
  username: string;
  temporaryPassword: string;
}
interface PermissionInfo {
  code: Permission;
  description: string;
}
interface RoleInfo {
  code: string; // /^[a-z][a-z0-9-]{1,29}$/
  name: string;
  permissions: Permission[];
  system: boolean;
  userCount: number;
}
interface RoleInput {
  // POST; PUT sin `code`
  code: string;
  name: string;
  permissions: Permission[];
}
interface ManagedUser {
  id: number;
  username: string;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string; // ISO UTC
}
interface CreatedUser {
  user: ManagedUser;
  temporaryPassword: string;
}
interface UserPatch {
  role?: string;
  active?: boolean;
}
interface Category {
  code: string;
  name: string;
  productCount: number;
}
interface SubCategory {
  code: string;
  name: string;
  categoryCode: string;
  productCount: number;
}
interface Page<T> {
  items: T[];
  total: number; // filas que cumplen búsqueda y filtros
  page: number;
  pageSize: number;
}
type SortOrder = 'asc' | 'desc';
interface ListQuery<S extends string> {
  page?: number; // 1 por defecto
  pageSize?: number; // 20 por defecto, máximo 100
  q?: string; // hasta 100 caracteres
  sort?: S; // 'id' por defecto
  order?: SortOrder; // 'asc' por defecto
}
type ProductSortField =
  | 'id'
  | 'upcCode'
  | 'upcDescription'
  | 'categoryCode'
  | 'subCategoryCode'
  | 'dateAdded'
  | 'updatedDate'
  | 'addedBy'
  | 'modifiedBy';
interface ProductListQuery extends ListQuery<ProductSortField> {
  categoryCode?: string;
  subCategoryCode?: string;
}
type UserSortField = 'id' | 'username' | 'role' | 'active' | 'createdAt';
interface UserListQuery extends ListQuery<UserSortField> {
  role?: string;
  active?: boolean;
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
  // POST y PUT; en PUT, upcCode igual al actual (ADR-021)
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
