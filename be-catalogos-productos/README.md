# be-catalogos-productos

API del Catálogo de Productos UPC. NestJS, TypeScript, PostgreSQL y Prisma. Reglas en
[`docs/GOVERNANCE.md`](docs/GOVERNANCE.md); decisiones en [`docs/adr/`](docs/adr/README.md).

## Requisitos

- Node.js 22 LTS o superior y npm.
- PostgreSQL 16 levantado con el `docker-compose.yml` de la raíz del repositorio.

Esta sección cubre solo la API. Para levantar todo en orden (base, API, carga inicial y Front), ver
el [README de la raíz](../README.md); con más detalle y problemas frecuentes, la
[guía local](../DESPLIEGUE.md). El Front tiene su propio [README](../fe-catalogos-productos/README.md).

## Cómo levantar

```bash
cp .env.example .env         # ajustar DATABASE_URL si POSTGRES_PORT no es 5432
npm install                  # genera también el cliente de Prisma
npm run db:migrate           # crea las tablas; al actualizar, aplica las migraciones nuevas
npm run db:load              # carga inicial del CSV
npm run start:dev            # http://localhost:3000
curl http://localhost:3000/health
# {"status":"ok","api":"ok","database":"ok"}; 503 con "database":"error" si la base no responde
```

En contenedor, desde la raíz del repositorio (con este `.env` ya copiado: de él toma `JWT_SECRET` y
el resto; la conexión a la base la fija el compose):

```bash
docker compose --profile api up -d --build   # aplica las migraciones al arrancar
docker compose ps                            # "api" pasa a (healthy) cuando /health responde
docker compose exec api npm run db:load:prod # carga inicial dentro del contenedor
```

Con la API en marcha, el contrato vivo está en `http://localhost:3000/docs` (OpenAPI) y el contrato
para el Front en [`docs/CONTRACT.md`](docs/CONTRACT.md).

## Credenciales

| Usuario                | Contraseña    | Rol     | Puede                                                   |
| ---------------------- | ------------- | ------- | ------------------------------------------------------- |
| `admin@prueba.local`   | `Admin123!`   | admin   | Todo: productos, catálogo, usuarios, roles, restablecer |
| `manager@prueba.local` | `Manager123!` | manager | Consultar productos y catálogo                          |

Los crea `npm run db:load` si no existen; repetir la carga no cambia sus contraseñas.

## Autenticación

La sesión viaja en dos cookies `httpOnly`: `access_token` (el JWT de adentro vence a los 15 minutos)
y `refresh_token` (pide uno nuevo y rota en cada uso). La sesión dura 7 días desde el login
([ADR-019](docs/adr/ADR-019-sesiones-con-refresh-rotado.md)). Los permisos se leen de la base en
cada petición ([ADR-018](docs/adr/ADR-018-rbac-en-base.md)).

```bash
API=http://localhost:3000
curl -c c.txt -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'      # 200 y cookies en c.txt
curl -b c.txt $API/auth/me                                           # usuario, rol y permisos
curl -b c.txt -c c.txt -X POST $API/auth/refresh                     # cookies nuevas
curl -b c.txt -X POST $API/auth/logout                               # 204, sesión revocada
curl -H 'Authorization: Bearer <accessToken>' $API/auth/me           # clientes sin cookies
```

Login y refresh admiten 5 intentos por minuto por IP (429 al sexto).

### Contraseñas

Restablecer genera una contraseña temporal que se muestra una vez y obliga a cambiarla: hasta
entonces la API solo responde `/auth/me`, `/auth/refresh`, `/auth/logout` y `/auth/change-password`
([ADR-020](docs/adr/ADR-020-restablecer-con-cambio-obligatorio.md)).

```bash
npm run user:reset-password -- manager@prueba.local                  # vía de soporte, sin sesión
curl -b c.txt -X POST $API/auth/users/manager@prueba.local/reset-password   # como admin
curl -b c.txt -X POST $API/auth/change-password -H 'Content-Type: application/json' \
  -d '{"currentPassword":"<temporal>","newPassword":"NuevaClave2026"}'      # 204
```

La nueva contraseña: de 8 a 72 caracteres, al menos una letra y un dígito, distinta de la actual.

### Usuarios y roles

Solo admin. `admin` y `manager` son roles del sistema y no se editan; se pueden crear roles propios
con cualquier permiso salvo los de administración. Quitar el acceso es desactivar, no borrar.

```bash
curl -b c.txt $API/permissions
curl -b c.txt -X POST $API/roles -H 'Content-Type: application/json' \
  -d '{"code":"lector","name":"Lector","permissions":["products:read","catalog:read"]}'
curl -b c.txt -X POST $API/users -H 'Content-Type: application/json' \
  -d '{"username":"ana@prueba.local","role":"lector"}'              # devuelve la temporal una vez
curl -b c.txt -X PATCH $API/users/ana@prueba.local -H 'Content-Type: application/json' \
  -d '{"active":false}'                                            # cierra sus sesiones
```

## Productos y catálogo

admin crea, edita y elimina; manager solo consulta (HU-04). La auditoría (`dateAdded`,
`updatedDate`, `addedBy`, `modifiedBy`) la pone la API con su reloj y el usuario de la sesión. El
UPC es texto de 12 dígitos con los ceros a la izquierda y no se edita después del alta
([ADR-021](docs/adr/ADR-021-upc-no-se-edita.md)). Los códigos de categoría y subcategoría se aceptan
con espacios o minúsculas.

```bash
curl -b c.txt $API/categories                                 # con productCount por categoría
curl -b c.txt $API/categories/BEB/subcategories
curl -b c.txt $API/products                                   # { items, total, page, pageSize }
curl -b c.txt "$API/products?q=azucar&categoryCode=beb&sort=upcDescription&order=desc&page=2&pageSize=10"
curl -b c.txt "$API/products?q=0104"                          # dígitos: busca en el UPC
curl -b c.txt "$API/users?role=manager&active=true&sort=username"
curl -b c.txt -X POST $API/products -H 'Content-Type: application/json' \
  -d '{"upcDescription":"Agua 600 ml","upcCode":"012345678905","categoryCode":"BEB","subCategoryCode":"BEB-AGU"}'
curl -b c.txt -X PATCH $API/products/<id> -H 'Content-Type: application/json' \
  -d '{"subCategoryCode":"BEB-JUG"}'                          # 200; updatedDate y modifiedBy cambian
curl -b c.txt -X PATCH $API/products/<id> -H 'Content-Type: application/json' \
  -d '{"upcCode":"731135748917"}'                             # 400: el UPC no se edita
curl -b c.txt -X DELETE $API/products/<id>                    # 204
```

Ediciones concurrentes: no hay control de versiones; si dos personas editan el mismo producto, gana
el último que guarda.

Los listados de productos y usuarios se buscan, filtran, ordenan y paginan en la API (20 por página,
hasta 100); la búsqueda no distingue mayúsculas ni tildes y los textos se ordenan en español. El
detalle está en la sección 5.6 de [docs/CONTRACT.md](docs/CONTRACT.md).

## Carga inicial

`npm run db:load` lee `CSV_PATH`, evalúa cada fila con la política de importación
([ADR-017](docs/adr/ADR-017-politica-de-importacion.md)) y aplica todo en una transacción. Solo
inserta lo que falta: repetirla no duplica ni modifica nada. También crea los roles, los permisos y
los dos usuarios del enunciado si no existen. Con el CSV entregado:

```text
Carga inicial del catálogo
  Filas leídas:                120
  Aceptadas:                   104
  Normalizadas:                3
  Aceptadas con observaciones: 4
  Rechazadas:                  9
    Cantidad de columnas inválida: 1
    Contradicción entre categoría y subcategoría: 1
    Duplicado exacto: 1
    Fecha inválida: 1
    SubCategoryCode vacío: 1
    UpcCode duplicado: 1
    UpcCode inválido: 3
  Categorías: 5 · Subcategorías: 17
  Productos válidos: 111 · insertados: 111 · ya existentes, sin cambios: 0
  Usuarios creados: admin@prueba.local, manager@prueba.local
  Reporte por fila: reports/load-2026-12-09T120000Z.json
```

El reporte guarda por fila la línea, el `Id` de origen, el resultado, los motivos (cada uno con un
código estable, como `invalid_upc_code`, y su texto), los valores originales y los normalizados. Las filas rechazadas y con observaciones salen además en el log.

### Carga masiva por la web

Un admin también puede cargar un CSV por la API ([ADR-023](docs/adr/ADR-023-carga-masiva-por-la-web.md),
contrato 5.7): mismo motor y misma política que la consola, separador `,` o `;`, columnas en
cualquier orden con `mapping`, hasta 5 MB y 20 000 filas. Responde 202 y la carga sigue en segundo
plano; consola y web quedan en el histórico.

```bash
curl -s -c c.txt -H 'Content-Type: application/json' \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}' http://localhost:3000/auth/login
curl -s -b c.txt -F file=@../data/productos.csv http://localhost:3000/imports        # 202, id
curl -s -b c.txt http://localhost:3000/imports/1/progress                            # avance
curl -s -b c.txt 'http://localhost:3000/imports/1/rows?outcome=rejected'             # rechazos
curl -s -b c.txt -OJ http://localhost:3000/imports/1/report                          # reporte
```

## Variables de entorno

| Variable               | Ejemplo                                                      | Uso                                           |
| ---------------------- | ------------------------------------------------------------ | --------------------------------------------- |
| `DATABASE_URL`         | `postgresql://prueba:prueba123@localhost:5432/productos_upc` | Conexión a PostgreSQL                         |
| `PORT`                 | `3000`                                                       | Puerto de la API                              |
| `JWT_SECRET`           | —                                                            | Firma de los tokens; solo en el servidor      |
| `JWT_EXPIRES_IN`       | `15m`                                                        | Vida del access token                         |
| `REFRESH_EXPIRES_IN`   | `7d`                                                         | Vida de la sesión desde el login              |
| `COOKIE_SECURE`        | `false`                                                      | Atributo `Secure` de las cookies              |
| `CORS_ORIGIN`          | `http://localhost:3001`                                      | Único origen permitido, con credenciales      |
| `EXPOSE_ERROR_DETAILS` | `false`                                                      | Detalle técnico en los errores; solo en local |
| `CSV_PATH`             | `../data/productos.csv`                                      | Fuente de la carga inicial                    |
| `LOG_LEVEL`            | `log`                                                        | `error`, `warn`, `log` o `debug`              |

La API no arranca si falta alguna o tiene un formato inválido, y el mensaje nombra cuáles.

## Pruebas

```bash
npm test                     # unitarias: carga, autenticación, usuarios, roles y productos
npm run test:e2e             # requiere la base del compose migrada y cargada (db:load)
npm run lint
```

## Arquitectura

Hexagonal por módulo (`auth`, `users`, `products`, `load`); `catalog` y `health` son servicios
simples de lectura. La dependencia apunta hacia adentro: `domain/` y `application/` no importan
NestJS, Prisma ni HTTP (lo vigila ESLint).

```text
interfaces/http, interfaces/cli   controladores, DTO, guard, comando de consola
        │ llaman a
application/                      casos de uso y puertos (interfaces)
        │ usan
domain/                           reglas: UpcCode, producto, errores de negocio
        ▲ implementan los puertos
infrastructure/                   adaptadores: Prisma, bcrypt, JWT, CSV, reloj
```

| Puerto                | Adaptador                   | Para qué                                     |
| --------------------- | --------------------------- | -------------------------------------------- |
| `ProductRepository`   | `PrismaProductRepository`   | Productos: alta, edición, listado y búsqueda |
| `SubCategoryLookup`   | `PrismaSubCategoryLookup`   | Validar categoría y subcategoría del cuerpo  |
| `UserRepository`      | `PrismaUserRepository`      | Usuario y permisos para login y sesión       |
| `SessionRepository`   | `PrismaSessionRepository`   | Sesiones y refresh tokens rotados            |
| `TokenService`        | `JwtTokenService`           | Firmar y verificar el access token (HS256)   |
| `PasswordHasher`      | `BcryptPasswordHasher`      | Hash de contraseñas                          |
| `UserAdminRepository` | `PrismaUserAdminRepository` | Administración de usuarios                   |
| `RoleRepository`      | `PrismaRoleRepository`      | Roles y sus permisos                         |
| `CatalogSource`       | `CsvCatalogSource`          | Leer el CSV de la carga inicial              |
| `LoadRepository`      | `PrismaLoadRepository`      | Guardar la carga en una transacción          |
| `LoadReport`          | `JsonLoadReport`            | Reporte por fila en `reports/`               |
| `Clock`               | `SystemClock`               | Fechas de auditoría                          |
| `RandomSource`        | `CryptoRandomSource`        | Contraseñas temporales y tokens              |

En las pruebas unitarias cada puerto tiene un doble en memoria (`*.test-doubles.ts`).

Recorrido de `POST /products`:

1. `SessionGuard` (global) lee la cookie o el `Bearer`, valida la sesión en la base y exige el
   permiso `products:create` que declara el controlador: 401 o 403.
2. El pipe global rechaza el carácter nulo y valida `CreateProductDto` (quita espacios, pasa los
   códigos a mayúsculas, rechaza campos no declarados): 400 con `details`.
3. `ProductsController.create` llama al caso de uso `CreateProduct` con el usuario de la sesión.
4. `CreateProduct`: `UpcCode.parse` (12 dígitos), categoría y subcategoría coherentes
   (`SubCategoryLookup`), UPC no repetido (`ProductRepository`) y auditoría con `Clock`.
5. `PrismaProductRepository.create` inserta; si otra petición ganó la carrera, la restricción
   `uq_products_upc_code` (P2002) se traduce a `DuplicateUpcCodeError`.
6. El filtro global convierte los errores de negocio en 400, 404 o 409 con `requestId`.

## Cómo agregar un campo o un endpoint

Un campo nuevo en productos, por ejemplo `brand`:

1. `prisma/schema.prisma` y `npm run db:migrate:dev -- --name products_brand` (genera la migración).
2. `domain/product.ts`: el campo en `ProductInput` y `ProductRecord`, con su regla si la tiene.
3. `application/`: los casos de uso que lo reciben y el puerto si cambia su firma; prueba unitaria
   con el doble en memoria.
4. `infrastructure/prisma-product.repository.ts`: leerlo y guardarlo (también en el `SELECT` del
   listado).
5. `interfaces/http/dto/products.dto.ts`: validación en los DTO de entrada y `ProductResponse`.
6. Prueba e2e, `docs/CONTRACT.md` y `CHANGELOG.md`.

Un endpoint nuevo: caso de uso en `application/` con su prueba, método en el controlador con
`@RequirePermission(...)` (o `@Public()`), DTO en `interfaces/http/dto/`, textos en
`src/common/messages/`, prueba e2e, contrato y CHANGELOG. Un permiso nuevo va en el enum
`Permission` y en la carga inicial, que se lo da al rol admin.

## Diferencias con el enunciado

Criterio: prevalecen las buenas prácticas. Cada diferencia tiene su ADR con el porqué y la petición
equivalente completa.

| #   | Enunciado                                 | Implementado                                                                         | ADR                                                                                                                          | Probar con                                                                                                                        |
| --- | ----------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `GET /auth/login?username=&password=`     | `POST /auth/login` con body JSON                                                     | [001](docs/adr/ADR-001-login-por-post.md)                                                                                    | `curl -X POST :3000/auth/login -H 'Content-Type: application/json' -d '{"username":"admin@prueba.local","password":"Admin123!"}'` |
| 2   | Secreto JWT enviado en `X-Jwt-Secret`     | Solo `JWT_SECRET` del servidor; header ignorado                                      | [002](docs/adr/ADR-002-secreto-jwt-solo-en-api.md)                                                                           | El header con cualquier valor no cambia la respuesta                                                                              |
| 3   | Token sin expiración                      | Access de 15 min y sesión de 7 días con refresh rotado                               | [019](docs/adr/ADR-019-sesiones-con-refresh-rotado.md) (reemplaza a [003](docs/adr/ADR-003-token-con-expiracion.md))         | Reusar una cookie de refresh ya usada: 401 y la sesión se cierra                                                                  |
| 4   | Token en `localStorage`                   | Cookie httpOnly + `POST /auth/logout`                                                | [004](docs/adr/ADR-004-token-en-cookie-httponly.md)                                                                          | `curl -c c.txt -X POST :3000/auth/login …` y luego `curl -b c.txt :3000/products`                                                 |
| 5   | Token en el body en escrituras            | Cookie o `Authorization: Bearer` en todo método                                      | [005](docs/adr/ADR-005-token-en-cookie-o-bearer.md)                                                                          | `curl -X POST :3000/products -H 'Authorization: Bearer <token>' …`                                                                |
| 6   | Contraseñas legibles por soporte          | bcrypt; restablecer con temporal de cambio obligatorio                               | [006](docs/adr/ADR-006-contrasenas-con-hash.md), [020](docs/adr/ADR-020-restablecer-con-cambio-obligatorio.md)               | `npm run user:reset-password -- manager@prueba.local`                                                                             |
| 7   | 401 distingue usuario de contraseña       | Un solo mensaje                                                                      | [007](docs/adr/ADR-007-login-invalido-mensaje-unico.md)                                                                      | Login con usuario inexistente y con contraseña mala: mismo `message`                                                              |
| 8   | Errores con detalle técnico completo      | Genérico + `requestId`; detalle en log                                               | [008](docs/adr/ADR-008-errores-sin-detalle-interno.md)                                                                       | Buscar el `requestId` de la respuesta en el log                                                                                   |
| 9   | CORS abierto                              | Solo `CORS_ORIGIN`                                                                   | [009](docs/adr/ADR-009-cors-restringido.md)                                                                                  | `curl -i :3000/health -H 'Origin: http://evil.local'`                                                                             |
| 10  | `GET /products/:id/delete`                | `DELETE /products/:id`                                                               | [010](docs/adr/ADR-010-eliminar-con-delete.md)                                                                               | `curl -X DELETE :3000/products/1 -H 'Authorization: Bearer <token>'`                                                              |
| 11  | `.env` en el repositorio                  | Solo `.env.example`                                                                  | [011](docs/adr/ADR-011-env-no-versionado.md)                                                                                 | `cp .env.example .env`                                                                                                            |
| 12  | `POST /load` sin token                    | Sin endpoint; `npm run db:load`                                                      | [012](docs/adr/ADR-012-carga-solo-por-cli.md)                                                                                | `npm run db:load`                                                                                                                 |
| 13  | `UpcCode` numérico                        | Texto de 12 dígitos                                                                  | [013](docs/adr/ADR-013-upccode-como-texto.md)                                                                                | El producto 102 del CSV conserva `010433218194`                                                                                   |
| 14  | Auditoría enviada por el Front            | La fija el servidor                                                                  | [022](docs/adr/ADR-022-auditoria-enviada-se-rechaza.md) (reemplaza a [014](docs/adr/ADR-014-auditoria-desde-el-servidor.md)) | Enviar `addedBy`: 400 por campo no permitido; la respuesta de un alta trae el usuario de la sesión                                |
| 15  | Unicidad verificada en el Front           | Restricción única y 409                                                              | [015](docs/adr/ADR-015-unicidad-upc-en-la-api.md)                                                                            | Crear dos veces el mismo `upcCode`: 409                                                                                           |
| 16  | Cargar todas las filas tal como vienen    | Cuarentena con resumen y reporte                                                     | [016](docs/adr/ADR-016-carga-con-cuarentena.md)                                                                              | `npm run db:load` dos veces: mismos conteos; reporte en `reports/`                                                                |
| 17  | Dos roles fijos; el rol viaja en el token | Permisos en la base, leídos en cada petición; roles propios y usuarios desactivables | [018](docs/adr/ADR-018-rbac-en-base.md)                                                                                      | Desactivar a un usuario con sesión abierta: su petición siguiente da 401                                                          |
| 18  | Editar todos los campos del producto      | El UPC queda fijo desde el alta; se corrige eliminando y creando                     | [021](docs/adr/ADR-021-upc-no-se-edita.md)                                                                                   | `PATCH /products/1` con otro `upcCode`: 400                                                                                       |

## Supuestos y decisiones

Las decisiones técnicas de alcance local están en la sección 10 de la gobernanza (D-01 a D-08). Las
que se tomen durante la implementación se agregan aquí con fecha, motivo y alternativa descartada.

| Fecha      | Decisión                                                                                         | Motivo                                                                                              | Alternativa descartada                                          |
| ---------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 2026-12-09 | `@nestjs/config` fijado en 4.0.4                                                                 | La línea 12 se publica solo como ESM y el proyecto es CommonJS (Nest 11); Jest no la carga          | Migrar el proyecto a ESM o transformar `node_modules` en Jest   |
| 2026-12-09 | `test:e2e` corre Jest con `--experimental-vm-modules`                                            | Prisma 7 carga su motor de consultas con `import()` dinámico, que Jest solo admite con esa opción   | Simular la base en los e2e: dejaría sin probar la conexión real |
| 2026-12-09 | Valores de dominio, parámetros y textos centralizados en `src/common/{enums,constants,messages}` | Un solo lugar para cambiar un texto o un valor; los motivos se agrupan por código y no por texto    | Constantes locales en cada archivo                              |
| 2026-12-09 | La regla de capas se aplica con `no-restricted-imports` de ESLint                                | Cubre las dos reglas que importan (dominio y aplicación sin infraestructura) sin otra dependencia   | `eslint-plugin-boundaries`, que la gobernanza mencionaba        |
| 2026-12-09 | Un producto que ya existe por su UPC no se toca en la carga; uno borrado por la API reaparece    | No pisar en silencio las ediciones hechas desde la aplicación; el CSV es la fuente oficial          | Actualizar desde el CSV en cada carga                           |
| 2026-12-09 | `@nestjs/jwt` 11.0.2 y `@nestjs/throttler` 6.8.0, versiones fijas                                | Líneas CommonJS compatibles con Nest 11, como `@nestjs/config`                                      | Las líneas siguientes, publicadas solo como ESM                 |
| 2026-12-09 | Un solo guard global decide sesión, contraseña temporal y permiso, en ese orden                  | Seguro por defecto y un orden explícito; la decisión vive en el caso de uso `AuthenticateRequest`   | Un guard por chequeo, con orden implícito entre ellos           |
| 2026-12-09 | El último admin activo se protege bloqueando las filas de los admins en la misma transacción     | Dos admins que se desactivan a la vez no dejan la base sin administradores                          | Comprobar antes de actualizar, sin bloqueo                      |
| 2026-12-09 | Una migración de datos da a `admin` los cuatro permisos de administración                        | Las bases ya cargadas los reciben con `db:migrate`, sin repetir la carga                            | Exigir `db:load` tras actualizar                                |
| 2026-12-09 | `added_by` y `modified_by` pasan a 150 caracteres                                                | Guardan el usuario completo y `POST /users` admite usuarios de hasta 150                            | Recortar el usuario en la auditoría                             |
| 2026-12-09 | Ediciones concurrentes: gana el último que guarda                                                | Un solo admin edita en la práctica; un control de versiones exigiría cambiar el contrato y el Front | Control optimista con versión o `updatedDate` en la edición     |
| 2026-12-09 | Categoría o subcategoría inexistente en el cuerpo → 400, no 404                                  | La ruta existe; lo que falla es un dato del formulario, que el Front marca por `details`            | 404, que el Front confundiría con un producto inexistente       |
| 2026-12-09 | Las pruebas e2e tienen 30 s por prueba                                                           | Corren en paralelo con bcrypt de costo real; algunas superaban los 5 s por defecto                  | Correrlas en serie (cuatro veces más lento)                     |
