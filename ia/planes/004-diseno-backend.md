# Plan 004 · Diseño del backend (HU-01 a HU-04)

- **Fecha:** 2026-12-09
- **Origen:** sesión de brainstorming del 2026-12-09 (ver `prompts/006-brainstorming-backend.md`)
- **Proyecto:** API
- **Estado:** Aprobado el 2026-12-09

## 1. Intención

Construir la API del catálogo para que un dueño del catálogo cargue el CSV sin perder registros en
silencio, un admin administre productos y un manager los consulte, con una autenticación que no
exponga secretos ni tokens. El evaluador debe poder levantarla, cargarla y probar cada historia con
curl en minutos y entender cada decisión en la defensa.

## 2. Objetivos, no objetivos y anti-objetivos

| Objetivos                                                                          | No objetivos                       | Anti-objetivos (fracaso aunque funcione)               |
| ---------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------ |
| HU-01 a HU-04 completas y demostrables con curl                                    | CRUD de categorías y subcategorías | Perder o inventar un registro del CSV sin dejar rastro |
| Carga con política Aceptado / Normalizado / Aceptado con observaciones / Rechazado | Administración de usuarios por UI  | Un token o secreto expuesto al navegador o a los logs  |
| RBAC leído de la base en cada petición                                             | Paginación, búsqueda, filtros      | Un endpoint que no esté en el contrato                 |
| Contrato publicado y espejado en el Front                                          | Límite de intentos de login        | Código en `domain/` que importe NestJS o Prisma        |
| `/health` como healthcheck del compose                                             | Cambio obligatorio de contraseña   | Un commit que deje `main` sin compilar                 |

## 3. Restricciones

- Gobernanza `be-catalogos-productos/docs/GOVERNANCE.md` y ADR 001 a 016.
- Contrato `be-catalogos-productos/docs/CONTRACT.md` (este diseño lo implementa).
- Node 22 LTS, NestJS 11, Prisma, PostgreSQL 16 del compose. Puerto 3000.
- Tiempo: entrega el mismo día. Lo obligatorio primero; pruebas y `/health` son extras que aquí se
  tratan como parte del trabajo porque cuestan poco con adaptadores en memoria.

## 4. Enfoques considerados

| Decisión              | Opciones                                                                                        | Elegida           | Por qué                                                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------- |
| Orden de construcción | A vertical por HU en orden del PDF · B horizontal por capa · C vertical empezando por productos | A                 | Sigue la prioridad evaluada; esquema completo en una migración; cada HU deja `main` demostrable |
| Refresh               | A renovación deslizante del mismo token · B access corto + refresh token rotado en base         | B                 | Permite revocar sesiones y es coherente con el RBAC en base                                     |
| Rol en cada petición  | Del token (sin estado) · De la base                                                             | Base              | Un usuario cambiado o borrado pierde acceso al instante                                         |
| Filas dudosas del CSV | Rechazar todo lo raro · Cuarentena con cuatro resultados                                        | Cuatro resultados | No inventar, no perder en silencio, no comprometer la base                                      |
| Borrado de productos  | Físico · Lógico                                                                                 | Físico            | Nadie recupera productos; el lógico agrega columna y filtro en cada consulta                    |

## 5. Modelo de datos

| Tabla              | Columnas                                                                                                                                                   | Restricciones                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `categories`       | `id`, `code`, `name`, `created_at`                                                                                                                         | `uq_categories_code`                                                                                                     |
| `sub_categories`   | `id`, `code`, `name`, `category_id`, `created_at`                                                                                                          | `uq_sub_categories_code`, `fk_sub_categories_category_id`                                                                |
| `products`         | `id`, `upc_description` nullable, `upc_code` varchar(12), `sub_category_id`, `source_id` nullable, `date_added`, `updated_date`, `added_by`, `modified_by` | `uq_products_upc_code`, `chk_products_upc_code` (12 dígitos), `fk_products_sub_category_id`, índice en `sub_category_id` |
| `roles`            | `id`, `code`, `name`                                                                                                                                       | `uq_roles_code`                                                                                                          |
| `permissions`      | `id`, `code`, `description`                                                                                                                                | `uq_permissions_code`                                                                                                    |
| `role_permissions` | `role_id`, `permission_id`                                                                                                                                 | PK compuesta, foráneas                                                                                                   |
| `users`            | `id`, `username`, `password_hash`, `role_id`, `created_at`, `updated_at`                                                                                   | `uq_users_username`, `fk_users_role_id`                                                                                  |
| `sessions`         | `id`, `user_id`, `created_at`, `revoked_at` nullable                                                                                                       | `fk_sessions_user_id`, índice en `user_id`                                                                               |
| `refresh_tokens`   | `id`, `session_id`, `token_hash`, `expires_at`, `revoked_at` nullable, `replaced_by_id` nullable, `created_at`                                             | `uq_refresh_tokens_token_hash`, `fk_refresh_tokens_session_id`, índice en `session_id`                                   |

Fechas en `timestamptz` UTC. El producto guarda solo `sub_category_id`; la categoría se deriva por
join (una subcategoría pertenece a una sola categoría). Nombre de categoría y subcategoría igual al
código.

## 6. HU-01 · Carga inicial

Caso de uso `LoadCatalog` con puertos `CatalogSource` (lee el CSV), `CatalogRepository`,
`ProductRepository`, `UserRepository`, `RoleRepository`, `PasswordHasher`, `LoadReport` (escribe el
reporte) y `Clock`. Entrada por `interfaces/cli/load.command.ts` (`npm run db:load`).

### Política de importación

Cada fila termina en exactamente un resultado con su motivo:

| Resultado                  | Significa                                                              |
| -------------------------- | ---------------------------------------------------------------------- |
| Aceptado                   | Entra tal cual                                                         |
| Normalizado                | Entra con una transformación de forma; se guardan original y resultado |
| Aceptado con observaciones | Entra, pero hay algo que el negocio debe saber                         |
| Rechazado                  | No entra; el motivo cita la regla incumplida                           |

Principio: no inventar información, no perder registros en silencio, no comprometer la integridad.

### Reglas, en orden de aplicación por fila

1. Columnas: si la fila no tiene exactamente las 9 columnas → Rechazado («columnas desplazadas»).
2. Recorte de espacios en todos los campos → Normalizado si cambió algo.
3. Códigos de categoría y subcategoría a mayúsculas → Normalizado si cambió.
4. `UpcCode`: debe ser 12 dígitos tras el recorte. Otra cosa (11 dígitos, notación científica,
   letras) → Rechazado. No se completan ceros: en este archivo hacerlo crea un duplicado (103 →
   102).
5. `SubCategoryCode` vacío → Rechazado. `CategoryCode` vacío con subcategoría válida → se deduce del
   prefijo antes del guion y → Aceptado con observaciones («categoría deducida de X»).
6. Subcategoría cuyo prefijo no coincide con la categoría indicada → Rechazado («contradicción entre
   categoría y subcategoría»).
7. Fechas: ISO UTC válida → ok. `dd/mm/yyyy HH:mm` → se convierte asumiendo UTC → Normalizado con
   observación. Fecha inexistente (30 de febrero) u otro formato → Rechazado.
8. `UpdatedDate` anterior a `DateAdded` → Aceptado con observaciones, fechas conservadas.
9. `UpcDescription` vacía → se guarda `null` → Aceptado con observaciones.
10. UPC ya visto en el archivo (o ya en la base con otro `source_id`) → Rechazado («duplicado de la
    fila N»). Fila idéntica a otra → Rechazado («duplicado exacto»).
11. `Id` de origen repetido con UPC distinto → Aceptado con observaciones («Id de origen repetido»).

Resultado esperado con el CSV entregado (120 filas): 111 productos cargados (104 aceptados, 3
normalizados: 107, 108 y 116; 4 aceptados con observaciones: 50 segunda aparición, 111, 113 y 117) y
9 rechazados: 2 repetida, 101, 103, 104, 105, 112, 114, 115 y 118. 5 categorías y 17 subcategorías.
El plan verifica estas cifras.

### Idempotencia y transacción

Categorías y subcategorías por `code` con upsert. Productos por `upc_code`: la carga solo inserta lo
que falta. Un producto que ya existe por su UPC no se toca (aunque el admin lo haya editado o lo
haya creado por la API) y el reporte lo marca «ya existente, sin cambios». Un producto borrado por
la API vuelve a aparecer, porque el CSV es la fuente oficial. Usuarios, roles y permisos por
`code`/`username` con upsert; las contraseñas de los dos usuarios del PDF se escriben solo si el
usuario no existe (no se pisa una contraseña restablecida). Todo en una transacción; si algo
inesperado falla, no queda nada a medias. Repetir la carga devuelve el mismo resumen.

### Resumen y reporte

Consola: conteos por resultado y por entidad. Archivo `reports/load-<fecha ISO>.json` con, por fila:
`line`, `sourceId`, `outcome`, `reasons[]`, `original`, `normalized`. Las filas rechazadas y con
observaciones también van al log en `warn`.

## 7. HU-03 · Autenticación y RBAC

| Pieza             | Diseño                                                                                                                                       |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `Login`           | Busca usuario, compara bcrypt (costo 12), crea sesión, emite access (15 min, `sub`, `sid`) y refresh (7 días)                                |
| Refresh token     | Aleatorio de 64 bytes; en base solo su hash SHA-256; rota en cada uso; el anterior queda revocado y apunta al nuevo                          |
| `RefreshSession`  | Valida cookie, rota, emite par nuevo. Reuso de uno revocado → revoca esa sesión y 401                                                        |
| `Logout`          | Revoca la sesión del `sid` del access token (y sus refresh tokens) y borra cookies                                                           |
| `GetCurrentUser`  | Usuario, rol y permisos desde la base                                                                                                        |
| `ResetPassword`   | Genera contraseña aleatoria, guarda hash, revoca refresh tokens del usuario, devuelve la temporal una vez. Entradas: endpoint (admin) y CLI  |
| Guard de sesión   | Cookie `access_token` o Bearer; verifica firma y expiración; carga usuario con rol y permisos en una consulta; adjunta `actor` a la petición |
| Guard de permisos | `@RequirePermission('products:create')`; sin el permiso → 403                                                                                |
| Cookies           | `HttpOnly`, `SameSite=Strict`, `Secure` según `COOKIE_SECURE`; refresh con `Path=/auth/refresh`                                              |

Variables nuevas respecto a la gobernanza: `JWT_EXPIRES_IN` pasa a `15m`; `REFRESH_EXPIRES_IN=7d`.
Un solo mensaje de 401 en login.

### Sesiones: cómo se enlazan access y refresh (decisión del constructor tras la revisión)

- Cada login crea una **sesión** (`sessions`: `id`, `user_id`, `created_at`, `revoked_at`). Los
  refresh tokens pertenecen a una sesión (`refresh_tokens.session_id`). El access token lleva el
  claim `sid` con el id de la sesión.
- **Logout** no necesita la cookie de refresh (su `Path` es `/auth/refresh` y el navegador no la
  envía a `/auth/logout`): revoca la sesión del `sid` del access token y, con ella, todos sus
  refresh tokens. Cerrar sesión en curl no afecta a la del navegador.
- **Reuso de un refresh revocado** revoca solo esa sesión, no todas las del usuario.
- **Refresh concurrente** (dos pestañas): el servidor es estricto; el Front serializa el refresh
  (una sola llamada en vuelo, las demás esperan su resultado). Queda escrito en el contrato,
  sección 2. Sin ventana de gracia: menos código y un comportamiento fácil de explicar.
- Al restablecer contraseña se revocan todas las sesiones del usuario.

## 8. HU-02 · Productos y catálogo

- `CreateProduct`, `UpdateProduct` (sirve a PUT y PATCH), `DeleteProduct`, `GetProduct`,
  `ListProducts`. Reglas en `domain/`: `UpcCode` como objeto de valor; la subcategoría debe
  pertenecer a la categoría; `upcDescription` opcional.
- Auditoría: al crear, `dateAdded = updatedDate = Clock.now()`, `addedBy = modifiedBy = actor`; al
  editar, solo `updatedDate` y `modifiedBy`.
- Unicidad: el caso de uso consulta antes y el adaptador traduce la violación de
  `uq_products_upc_code` a `DuplicateUpcCodeError` (409) por si hay carrera.
- Catálogo: servicio simple de lectura con 404 si la categoría no existe.

## 9. Transversal

- Filtro global de errores: errores de dominio → código HTTP (tabla del contrato); validación de DTO
  → 400 con `details`; resto → 500 genérico con `requestId`, detalle al log, `EXPOSE_ERROR_DETAILS`
  para local.
- Interceptor de `requestId`. Logger de NestJS con los niveles de la gobernanza.
- OpenAPI con `@nestjs/swagger` en `/docs`, con ejemplos del contrato.
- Configuración validada con `class-validator`; la API no arranca si falta una variable.
- `/health`: consulta `SELECT 1`; 503 si falla. La API no va en el compose: corre con
  `npm run start:dev`; el compose queda como se recibió.

## 10. Pruebas

| Nivel    | Qué                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------ |
| Unitaria | `LoadCatalog` con fuente en memoria: cada regla de la política con la fila real del CSV que la provoca |
| Unitaria | `CreateProduct`/`UpdateProduct`: obligatorios, UPC duplicado, subcategoría ajena                       |
| Unitaria | `Login`, `RefreshSession` (rotación y reuso), `ResetPassword`                                          |
| e2e      | 401 sin sesión, 403 manager en escrituras, flujo login → crear → refresh → logout, `/health`           |

## 11. Documentación que cambia

ADR nuevos: 017 política de importación, 018 RBAC en base, 019 sesiones con access corto y refresh
token rotado (reemplaza a ADR-003: el índice de ADR marca 003 como reemplazada por 019, sin editar
su texto), 020 restablecer contraseña por endpoint y CLI. También cambian `CONTEXT.md` (Token,
Sesión) y `.env.example` (`JWT_EXPIRES_IN=15m`, `REFRESH_EXPIRES_IN=7d`). Gobernanza: contrato
(4.3), variables (4.6), módulos (sección 3) y permisos. README del backend: secciones de la sección
13 a medida que cada HU llega. CHANGELOG por HU. Gobernanza del Front: `lib/session` puede no
guardar nada gracias a `/auth/me`.

## 12. Queda a criterio del constructor

Nombres internos de archivos dentro de la convención; forma exacta del `LoadReport` en consola;
textos de los mensajes de error no listados en el contrato; orden de las migraciones de Prisma; cómo
simular la base en los e2e (base real del compose o esquema de prueba).
