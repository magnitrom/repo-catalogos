# Gobernanza del backend · be-catalogos-productos

Todo cambio en este proyecto sigue esta gobernanza. Si una regla deja de servir, se cambia aquí y se
registra la decisión como ADR en `docs/adr/`; no se ignora.

Proyecto: API del Catálogo de Productos UPC. Stack obligatorio y no negociable: Node.js 22 LTS, npm,
NestJS, TypeScript, PostgreSQL 16 con el `docker-compose.yml` de la raíz del repositorio, Prisma
como ORM. Puerto 3000. Zona horaria UTC en todo. El Front tiene su propia gobernanza en
[`fe-catalogos-productos/docs/GOVERNANCE.md`](../../fe-catalogos-productos/docs/GOVERNANCE.md);
desde aquí solo se enlaza para el contrato de la API (sección 4.3).

Tiempo limitado: lo obligatorio es HU-01 a HU-04. Ninguna regla de este documento puede costar más
tiempo del que ahorra. Criterio general: prevalecen las buenas prácticas; cada desvío del enunciado
se documenta en un ADR y se lista en «Diferencias con el enunciado» del README.

## Índice

1. [Objetivo y alcance](#1-objetivo-y-alcance)
2. [Principios](#2-principios)
3. [Estructura](#3-estructura)
4. [Convenciones](#4-convenciones)
5. [Calidad](#5-calidad)
6. [Rendimiento](#6-rendimiento)
7. [Observabilidad](#7-observabilidad)
8. [Seguridad](#8-seguridad)
9. [Dependencias](#9-dependencias)
10. [Decisiones](#10-decisiones)
11. [Ramas, commits y entrega](#11-ramas-commits-y-entrega)
12. [Uso de IA](#12-uso-de-ia)
13. [Documentación](#13-documentación)
14. [Referencias](#14-referencias)

## 1. Objetivo y alcance

| Dentro                                                 | Fuera                              |
| ------------------------------------------------------ | ---------------------------------- |
| Carga inicial desde `data/productos.csv` (HU-01)       | CRUD de categorías y subcategorías |
| CRUD de productos (HU-02)                              | Administración de usuarios y roles |
| Consulta de solo lectura de categorías y subcategorías | El Front (proyecto hermano)        |
| Login con JWT HS256 y logout (HU-03)                   |                                    |
| Roles `admin` y `manager` aplicados en la API (HU-04)  |                                    |
| `/health` con estado de API y base de datos (HU-E2)    |                                    |
| Pruebas unitarias y e2e (HU-E1)                        |                                    |

## 2. Principios

| Principio                     | Qué significa aquí                                                       |
| ----------------------------- | ------------------------------------------------------------------------ |
| Contrato primero              | Rutas, DTO y códigos HTTP se fijan antes del código y viven en OpenAPI.  |
| Reglas de negocio en servidor | El Front valida para la experiencia; la API decide y responde 400/409.   |
| Seguro por defecto            | Lo que no está decidido se hace de la forma segura (sección 8).          |
| Reproducible                  | Levantar BD, migrar, cargar y arrancar sale de comandos documentados.    |
| KISS                          | La solución más simple que cumple la HU. Nada «por si acaso».            |
| DRY con regla de tres         | Se abstrae a la tercera repetición, no a la segunda.                     |
| Entrega incremental           | Cada commit deja `main` funcional y cita su HU.                          |
| Documentación al día          | Código y documentación cambian en el mismo commit.                       |
| Explicable                    | Todo se puede explicar y modificar en vivo en la defensa.                |
| Contrato publicado            | `@nestjs/swagger` en `/docs`; DTO validados con `class-validator`.       |
| Arquitectura hexagonal        | Las reglas viven en `domain/` y no conocen NestJS, Prisma, HTTP, JWT ni  |
|                               | CSV. Las dependencias apuntan hacia el dominio.                          |
| Adaptador por librería        | Toda librería externa entra por un puerto propio y un adaptador.         |
|                               | Cambiar de librería toca un archivo y el módulo que lo registra.         |
| Falla al arrancar             | Configuración faltante o inválida detiene el arranque con mensaje claro. |

## 3. Estructura

| Carpeta                           | Responsabilidad                                   | No va aquí                        |
| --------------------------------- | ------------------------------------------------- | --------------------------------- |
| `src/<módulo>/domain/`            | Entidades, objetos de valor (`UpcCode`), reglas,  | Decoradores de NestJS, Prisma,    |
|                                   | errores tipados.                                  | HTTP, JWT, CSV, `Date.now()`.     |
| `src/<módulo>/application/`       | Casos de uso y puertos (interfaces).              | Implementaciones concretas.       |
| `src/<módulo>/infrastructure/`    | Adaptadores: Prisma, JWT, CSV, hash, reloj; mapeo | Reglas de negocio.                |
|                                   | dominio ↔ ORM.                                    |                                   |
| `src/<módulo>/interfaces/http/`   | Controladores delgados, DTO, guards, decoradores. | Lógica: solo traduce y delega.    |
| `src/<módulo>/interfaces/cli/`    | Comandos (`db:load`, `user:reset-password`).      | Lógica: solo invoca casos de uso. |
| `src/<módulo>/<módulo>.module.ts` | Enlaza puertos con adaptadores por tokens.        | Lógica.                           |
| `src/common/`                     | Filtro global de errores, middleware de request   | Nada de un módulo concreto.       |
|                                   | id, utilidades compartidas por tres o más.        |                                   |
| `src/common/enums/`               | Todo valor de dominio con nombre: resultados,     | Valores sueltos en el código.     |
|                                   | motivos, roles, permisos, variables, rutas.       |                                   |
| `src/common/constants/`           | Patrones, límites, parámetros, matriz RBAC,       | Lógica.                           |
|                                   | usuarios semilla, tokens de inyección.            |                                   |
| `src/common/messages/`            | Todo texto para personas: errores, motivos de la  | Textos dentro de reglas, adapta-  |
|                                   | carga, consola.                                   | dores o controladores.            |
| `src/config/`                     | Carga y validación de variables de entorno.       | Lectura de `process.env` fuera.   |
| `prisma/`                         | `schema.prisma` y `migrations/`.                  | Datos semilla con lógica.         |
| `reports/`                        | Reportes de la carga (ignorada por git).          | Nada versionado.                  |
| `test/`                           | Pruebas e2e (`*.e2e-spec.ts`).                    | Pruebas unitarias (van junto al   |
|                                   |                                                   | archivo).                         |

Módulos: `auth`, `users`, `products`, `catalog`, `load`, `health`.

| Módulo     | Capas completas | Casos de uso y puertos                                                 |
| ---------- | --------------- | ---------------------------------------------------------------------- |
| `products` | Sí              | `CreateProduct`, `UpdateProduct`, `DeleteProduct`, `GetProduct`,       |
|            |                 | `ListProducts`; puertos `ProductRepository`, `CatalogRepository`,      |
|            |                 | `Clock`.                                                               |
| `auth`     | Sí              | `Login`, `RefreshSession`, `Logout`, `AuthenticateRequest`,            |
|            |                 | `ChangePassword`, `ResetPassword`; puertos `UserRepository`,           |
|            |                 | `SessionRepository`, `TokenService`, `PasswordHasher`, `Clock`,        |
|            |                 | `RandomSource`.                                                        |
| `users`    | Sí              | `ListPermissions`, `ListRoles`, `GetRole`, `CreateRole`, `UpdateRole`, |
|            |                 | `DeleteRole`, `ListUsers`, `GetUser`, `CreateUser`, `UpdateUser`;      |
|            |                 | puertos `RoleRepository`, `UserAdminRepository` y, de `auth`,          |
|            |                 | `SessionRepository`, `PasswordHasher`, `RandomSource`.                 |
| `load`     | Sí              | `LoadCatalog`; puertos `CatalogSource`, `CatalogRepository`,           |
|            |                 | `ProductRepository`, `UserRepository`, `PasswordHasher`, `LoadReport`. |
| `catalog`  | No              | Servicio simple de lectura de categorías y subcategorías. Sin reglas   |
|            |                 | propias; decisión D-02.                                                |
| `health`   | No              | Servicio simple que consulta la BD. Decisión D-02.                     |

Receta para una HU o un cambio: `domain/` → caso de uso con su puerto → prueba con adaptador en
memoria → adaptador real → controlador, DTO y guard → módulo → OpenAPI, README y CHANGELOG.

## 4. Convenciones

### 4.1 Nombres

| Elemento             | Convención                                | Ejemplo                           |
| -------------------- | ----------------------------------------- | --------------------------------- |
| Archivos             | kebab-case con sufijo de rol              | `create-product.use-case.ts`      |
| Puertos              | `<nombre>.port.ts`, sin prefijo `I`       | `product.repository.port.ts`      |
| Adaptadores          | Tecnología como prefijo                   | `prisma-product.repository.ts`    |
| Controladores        | `<recurso>.controller.ts`                 | `products.controller.ts`          |
| DTO                  | `<acción>-<recurso>.dto.ts`               | `create-product.dto.ts`           |
| Guards               | `<tema>.guard.ts`                         | `roles.guard.ts`                  |
| Comandos             | `<tema>.command.ts`                       | `load.command.ts`                 |
| Clases               | PascalCase; adaptadores con la tecnología | `PrismaProductRepository`         |
| Tokens de inyección  | UPPER_SNAKE_CASE                          | `PRODUCT_REPOSITORY`              |
| Constantes y entorno | UPPER_SNAKE_CASE                          | `JWT_SECRET`                      |
| Errores de dominio   | Sufijo `Error`                            | `DuplicateUpcCodeError`           |
| Pruebas unitarias    | `<archivo>.spec.ts` junto al archivo      | `create-product.use-case.spec.ts` |
| Pruebas e2e          | `test/<módulo>.e2e-spec.ts`               | `test/products.e2e-spec.ts`       |

### 4.2 Código

- TypeScript estricto: `strict` y `noUncheckedIndexedAccess`; sin `any` explícito.
- `import type` para tipos. ESLint y Prettier: comillas simples, punto y coma, 100 columnas.
- TSDoc en las fronteras públicas (puertos, casos de uso, DTO). Comentarios que explican el porqué.
- Sin `console.log` ni código comentado en commits. El logger es el de NestJS (sección 7).
- Idioma: identificadores en inglés; documentación, mensajes al usuario y commits en español
  (decisión D-03).
- Dependencias entre capas aplicadas con ESLint (`no-restricted-imports`): `domain/` no importa
  de ninguna otra capa; `application/` solo de `domain/`; `infrastructure/` e `interfaces/` de
  `application/` y `domain/`.
- Sin literales sueltos. Un valor de dominio con nombre es un `enum` de `src/common/enums`
  (`ImportOutcome.Rejected`, `Permission.ProductsRead`, `EnvKey.DatabaseUrl`); un patrón, límite o
  parámetro es una constante de `src/common/constants`; un texto para personas sale de
  `src/common/messages`, con función cuando lleva datos. Cada carpeta tiene un `index.ts` y se
  importa por él. Son TypeScript puro: ESLint impide que importen librerías u otras capas, así
  cualquier capa puede usarlos. Las pruebas sí escriben los valores esperados literalmente: fijan
  el contrato.
- Un motivo o error lleva código estable (`enum`) y texto (`messages`): se agrupa y se compara por
  código, nunca por el texto.

### 4.3 API (contrato)

Rutas del PDF salvo las cambiadas por ADR (login, logout, eliminar, carga). El Front consume este
contrato desde `/docs` (OpenAPI).

Seguro por defecto: toda ruta exige sesión salvo las marcadas `@Public()`; cada una exige un permiso
concreto, no un rol (ADR-018). `admin` tiene todos; `manager`, `products:read` y `catalog:read`.

| Método            | Ruta                                      | Acceso                       | ADR      |
| ----------------- | ----------------------------------------- | ---------------------------- | -------- |
| POST              | `/auth/login`                             | Público, 5 por minuto por IP | 001, 007 |
| POST              | `/auth/refresh`                           | Cookie, 5 por minuto por IP  | 019      |
| POST              | `/auth/logout`                            | Público; revoca la sesión    | 019      |
| GET               | `/auth/me`                                | Sesión                       |          |
| POST              | `/auth/change-password`                   | Sesión                       | 020      |
| POST              | `/auth/users/:username/reset-password`    | `users:reset-password`       | 020      |
| GET               | `/permissions`, `/roles`, `/roles/:code`  | `roles:read`                 | 018      |
| POST, PUT, DELETE | `/roles`, `/roles/:code`                  | `roles:manage`               | 018      |
| GET               | `/users`, `/users/:username`              | `users:read`                 | 018      |
| POST, PATCH       | `/users`, `/users/:username`              | `users:manage`               | 018      |
| GET               | `/products`, `/products/:id`              | `products:read`              |          |
| POST              | `/products`                               | `products:create`            |          |
| PUT / PATCH       | `/products/:id`                           | `products:update`; UPC fijo  | 021      |
| DELETE            | `/products/:id`                           | `products:delete`            | 010      |
| GET               | `/categories`                             | `catalog:read`               |          |
| GET               | `/categories/:categoryCode/subcategories` | `catalog:read`               |          |
| GET               | `/health`                                 | Público                      |          |

Con una contraseña temporal pendiente de cambio solo responden `/auth/me`, `/auth/refresh`,
`/auth/logout` y `/auth/change-password` (ADR-020).

- La carga inicial no tiene endpoint: `npm run db:load` (ADR-012). La carga por la web va en
  `/imports` con sesión y permisos de admin, con el mismo motor que la consola (ADR-023).
- Token: cookie `access_token` (httpOnly) o `Authorization: Bearer` en cualquier método. Nunca en el
  body ni en la URL (ADR-004, ADR-005).
- Campos JSON en camelCase: `id`, `upcDescription`, `upcCode`, `categoryCode`, `subCategoryCode`,
  `dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`. `upcCode` es texto de 12 dígitos (ADR-013).
  La auditoría es de solo lectura: la fija el servidor y enviarla es 400 (ADR-022). El UPC no se edita después del
  alta (ADR-021).
- Entrada: se quitan los espacios alrededor de los textos y los códigos de categoría y subcategoría
  pasan a mayúsculas. Un error de negocio causado por un campo del cuerpo nombra ese campo en
  `details` (`DomainError` con `field`).
- Fechas: UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ` en entrada y salida.
- Listados: un listado que puede crecer se pagina en la API y responde
  `{ items, total, page, pageSize }`, con `page`, `pageSize` (20 por defecto, 100 como máximo),
  `q`, `sort` y `order` (`ListQueryDto` y `PageDefaults` en `common/`). El campo de `sort` sale de un
  enum del recurso y se traduce a la columna con una tabla fija: nunca se interpola texto del cliente
  en SQL. Desempate por `id` en el mismo sentido; los textos de productos se ordenan con
  `COLLATE "es-x-icu"`; `%`, `_` y `\` de la búsqueda se escapan (`escapeLike`), también en el
  `contains` de Prisma. El catálogo de solo lectura (categorías, roles, permisos) no se pagina.
- Un solo formato de error desde el filtro global:
  `{ statusCode, error, message, requestId, details? }`.

| Código | Cuándo                                             | `message` dice                         |
| ------ | -------------------------------------------------- | -------------------------------------- |
| 400    | Campo obligatorio ausente o inválido; categoría o  | Qué campo y qué formato se espera;     |
|        | subcategoría inexistente o ajena en el cuerpo; UPC | `details` nombra el campo              |
|        | distinto al actual al editar; `:id` inválido       |                                        |
| 401    | Sin token, token inválido o vencido, login fallido | Un solo mensaje para login (ADR-007);  |
|        |                                                    | «La sesión expiró…» si venció          |
| 403    | Sin el permiso, o contraseña temporal pendiente    | «No tienes permiso para esta acción» o |
|        |                                                    | «Debes cambiar tu contraseña…»         |
| 404    | Producto, categoría, usuario o rol de la ruta      | Qué no existe                          |
| 409    | `upcCode` duplicado (solo en el alta); usuario o   | «El código UPC ya existe» (ADR-015);   |
|        | rol existente; rol con usuarios; último admin      | el motivo en los demás                 |
|        | activo                                             |                                        |
| 429    | Más de 5 intentos por minuto en login o refresh    | «Demasiados intentos…»                 |
| 500    | Error inesperado                                   | Genérico; detalle en log por           |
|        |                                                    | `requestId` (ADR-008)                  |

### 4.4 Base de datos

- Tablas en plural y snake_case: `categories`, `sub_categories`, `products`, `users`.
- Columnas snake_case mapeadas a camelCase en Prisma con `@map`.
- Llave `id`; foráneas `<entidad>_id` (`sub_category_id`, `category_id`).
- Restricciones e índices con nombre: `uq_products_upc_code`, `chk_products_upc_code`,
  `uq_categories_code`, `uq_sub_categories_code`, `uq_users_username`,
  `fk_products_sub_category_id`, `fk_sub_categories_category_id`.
- `products.upc_code` es `varchar(12)` con `chk_products_upc_code` (ADR-013).
- `users.password_hash`, nunca `password` (ADR-006). `users.must_change_password` (ADR-020) y
  `users.active`: quitar el acceso es desactivar, no borrar (ADR-018).
- Sesiones en `sessions` y `refresh_tokens`; del refresh solo se guarda su SHA-256 (ADR-019).
- Histórico de cargas en `imports` e `import_rows` (ADR-023). Una sola carga en proceso por el
  índice único parcial `uq_imports_processing`.
- Auditoría en `timestamptz` UTC: `date_added`, `updated_date`; `added_by` y `modified_by` en
  `varchar(150)`, el largo de `users.username`.
- `source_id`: el `Id` del CSV, informativo y no único (el CSV repite Ids). La idempotencia de la
  carga usa `upc_code` (decisión D-05).
- Extensiones de PostgreSQL solo por migración: `unaccent` para buscar sin distinguir tildes, con
  parámetros enlazados. El escape de `%`, `_` y `\` va en SQL después de `unaccent`
  (`escapeLikeSql`), porque `unaccent` convierte `％` y `＿` en comodines.
- El esquema cambia solo por migraciones (`prisma migrate`). Nunca `db push` en `main`.

### 4.5 Scripts de npm

| Script                | Hace                                                    |
| --------------------- | ------------------------------------------------------- |
| `start:dev`           | API en modo watch en el puerto 3000                     |
| `build`               | Compila a `dist/`                                       |
| `start:prod`          | Arranca desde `dist/`                                   |
| `lint`                | ESLint sin warnings                                     |
| `format`              | Prettier sobre `src/` y `test/`                         |
| `test`                | Pruebas unitarias con Jest                              |
| `test:e2e`            | Pruebas e2e en serie contra la BD de desarrollo         |
| `db:migrate`          | Aplica migraciones pendientes                           |
| `db:load`             | Ejecuta la carga inicial y muestra el resumen (ADR-012) |
| `db:load:prod`        | La misma carga desde `dist/` (contenedor de la API)     |
| `user:reset-password` | Restablece la contraseña de un usuario (ADR-020)        |

### 4.6 Configuración

Validada al arrancar en `src/config/` con `class-validator` (la misma librería que los DTO; una sola
librería por necesidad). `.env.example` completo y comentado; `.env` no se versiona (ADR-011).

| Variable               | Por defecto             | Para qué                                     |
| ---------------------- | ----------------------- | -------------------------------------------- |
| `DATABASE_URL`         | la del compose          | Conexión a PostgreSQL                        |
| `PORT`                 | `3000`                  | Puerto de la API                             |
| `JWT_SECRET`           | valor de prueba         | Firma HS256; solo en el servidor (ADR-002)   |
| `JWT_EXPIRES_IN`       | `15m`                   | Vida del access token (ADR-019)              |
| `REFRESH_EXPIRES_IN`   | `7d`                    | Vida de la sesión y de las cookies (ADR-019) |
| `COOKIE_SECURE`        | `false`                 | `Secure` en la cookie; `true` fuera de local |
| `CORS_ORIGIN`          | `http://localhost:3001` | Único origen permitido (ADR-009)             |
| `EXPOSE_ERROR_DETAILS` | `false`                 | Detalle de errores en la respuesta (ADR-008) |
| `CSV_PATH`             | `../data/productos.csv` | Fuente de la carga inicial                   |
| `LOG_LEVEL`            | `log`                   | Nivel del logger                             |

## 5. Calidad

### Definition of Done por HU

- Todos los criterios de aceptación de la HU cumplidos y probados a mano con curl o el Front, con
  las diferencias de los ADR aplicadas.
- Validación de entrada y códigos HTTP según 4.3.
- Permisos aplicados en la API, no solo en el Front.
- Pruebas en verde (`npm test`, y `npm run test:e2e` si la HU toca HTTP).
- Lint limpio. OpenAPI, README y CHANGELOG al día. Commit que cita la HU.

### Checklist previa al commit

- `domain/` y `application/` sin importaciones de NestJS, Prisma, HTTP, JWT ni CSV.
- Sin datos sensibles en logs ni en respuestas (sección 7 y 8).
- `npm run lint` y `npm test` en verde. El proyecto compila.
- CHANGELOG actualizado si el commit es `feat` o `fix`.

### Pruebas (HU-E1)

| Qué se prueba                             | Nivel    | Cómo                                   |
| ----------------------------------------- | -------- | -------------------------------------- |
| Campos obligatorios                       | Unitaria | Caso de uso con repositorio en memoria |
| UPC único y formato de 12 dígitos         | Unitaria | Caso de uso con repositorio en memoria |
| Subcategoría pertenece a la categoría     | Unitaria | Caso de uso con repositorio en memoria |
| Carga idempotente y filas rechazadas      | Unitaria | `LoadCatalog` con fuente en memoria    |
| Login válido e inválido (un solo mensaje) | Unitaria | `Login` con hasher y tokens en memoria |
| 401 sin token o vencido, 403 para manager | e2e      | supertest                              |
| Auditoría fijada por el servidor          | e2e      | supertest                              |

Las pruebas no dependen del orden ni leen archivos fuera del repositorio (salvo el CSV de la raíz).
Sin meta de cobertura porcentual.

## 6. Rendimiento

- Índices en `upc_code` y en todas las foráneas.
- Carga en lote, en una transacción, con upsert por `upc_code`.
- Listados paginados en la API (20 por página, hasta 100; diseño 010): todos los productos se
  recorren por páginas con el `total`; búsqueda y orden en la base (decisión D-06).
- Sin N+1: el listado trae categoría y subcategoría con un `include` o un `join`.

## 7. Observabilidad

Logger de NestJS. Sin librerías de logging adicionales (KISS).

| Nivel   | Uso                                                                         |
| ------- | --------------------------------------------------------------------------- |
| `error` | Excepciones no controladas, con `requestId`, mensaje, stack y consulta.     |
| `warn`  | Filas rechazadas en la carga (fila, motivo), intentos de login fallidos.    |
| `log`   | Arranque, resumen de la carga, request entrante (método, ruta, estado).     |
| `debug` | Solo en local (`LOG_LEVEL=debug`). Nunca en commits como nivel por defecto. |

- Identificador por request (`x-request-id`, generado si no viene) en logs y en la respuesta de
  error. Es el enlace entre lo que ve el cliente y lo que ve soporte (ADR-008).
- Nunca contraseñas, tokens, cookies ni cuerpos de login en logs.
- La carga deja su detalle en `reports/load-<fecha>.json` (ADR-016).
- `/health` (HU-E2) responde `{ status, api, database }` y es el healthcheck de la API en el compose
  (perfil `api`, decisión D-08).

## 8. Seguridad

### Reglas por defecto

- Secretos solo en el servidor. Nunca en respuestas, logs ni en el Front.
- Contraseñas con hash. Tokens con expiración. Credenciales fuera de la URL.
- Errores sin detalle interno en la respuesta; el detalle va al log con `requestId`.
- CORS restringido al origen del Front, con credenciales.
- Escrituras nunca por GET. Ningún token en body ni URL.
- Auditoría tomada del token y del reloj del servidor.
- `.env` fuera del repositorio; solo `.env.example`.
- DTO con `whitelist` y `forbidNonWhitelisted`: un campo desconocido es 400.

### Áreas sensibles

Un cambio en estas carpetas exige revisar esta sección y citar el ADR en el commit: `src/auth/`,
guards, `src/common/` (filtro de excepciones), `prisma/migrations/`, `src/load/`.

### Conflictos con el enunciado: decisiones

Decididas el 2026-12-09 por la persona responsable: en los 16 puntos prevalece la práctica segura.
Cada una tiene su ADR en [`docs/adr/`](adr/README.md) con la petición equivalente para probar, y se
lista en «Diferencias con el enunciado» del README. Análisis previo en
[`ia/planes/003-conflictos-enunciado.md`](../../ia/planes/003-conflictos-enunciado.md).

| #   | Requisito del PDF                        | Decisión                                         | ADR |
| --- | ---------------------------------------- | ------------------------------------------------ | --- |
| 1   | Login por GET con credenciales en la URL | `POST /auth/login` con body JSON                 | 001 |
| 2   | Secreto JWT enviado por el Front         | Solo `JWT_SECRET` del servidor; header ignorado  | 002 |
| 3   | Token sin expiración                     | `JWT_EXPIRES_IN`, 8h por defecto; 401 al vencer  | 003 |
| 4   | Token en `localStorage`                  | Cookie httpOnly, SameSite=Strict; `/auth/logout` | 004 |
| 5   | Token en el body en escrituras           | Cookie o `Authorization: Bearer` en todo método  | 005 |
| 6   | Contraseñas legibles por soporte         | bcrypt (costo 12) y `user:reset-password`        | 006 |
| 7   | 401 distingue usuario de contraseña      | Un solo mensaje                                  | 007 |
| 8   | Errores con detalle técnico completo     | Genérico + `requestId`; detalle en log           | 008 |
| 9   | CORS abierto                             | Solo `CORS_ORIGIN`, con credenciales             | 009 |
| 10  | Eliminar con GET                         | `DELETE /products/:id`                           | 010 |
| 11  | `.env` commiteado                        | Solo `.env.example`; `cp .env.example .env`      | 011 |
| 12  | `POST /load` sin token                   | Sin endpoint; `npm run db:load`                  | 012 |
| 13  | `UpcCode` numérico                       | `varchar(12)` con restricción de 12 dígitos      | 013 |
| 14  | Auditoría enviada por el Front           | La fija el servidor; enviarla es 400             | 022 |
| 15  | Unicidad verificada en el Front          | Restricción única y 409 en la API                | 015 |
| 16  | Cargar todas las filas tal como vienen   | Cuarentena con normalización, resumen y reporte  | 016 |
| 17  | Editar todos los campos del producto     | El UPC queda fijo desde el alta                  | 021 |

El punto 17 surgió en la revisión del diseño de HU-02: editar el UPC de un producto del CSV haría que
el siguiente `db:load` lo duplicara.

## 9. Dependencias

- Toda dependencia nueva se justifica en el commit: para qué, alternativa descartada, licencia.
- Una sola librería por necesidad. Versiones exactas (sin `^` ni `~`) y `package-lock.json`
  commiteado. `npm audit` antes de la entrega; cada override justificado. Sin saltos de versión
  mayor durante la prueba.
- Toda librería entra por el patrón adaptador: un puerto en `application/` y un adaptador en
  `infrastructure/`.

| Necesidad     | Librería                               | Puerto / dónde se encapsula      |
| ------------- | -------------------------------------- | -------------------------------- |
| ORM           | `prisma`, `@prisma/client`             | `*Repository`                    |
| Validación    | `class-validator`, `class-transformer` | DTO y `src/config/`              |
| Configuración | `@nestjs/config`                       | `src/config/`                    |
| JWT           | `@nestjs/jwt`                          | `TokenService`                   |
| Cookies       | `cookie-parser`                        | Guard y controlador de `auth`    |
| Hash          | `bcrypt`                               | `PasswordHasher`                 |
| CSV           | `csv-parse`                            | `CatalogSource`                  |
| OpenAPI       | `@nestjs/swagger`                      | Decoradores en `interfaces/http` |
| Pruebas       | `jest`, `supertest` (vienen con Nest)  | —                                |
| Capas (lint)  | `eslint-plugin-boundaries`             | `eslint.config`                  |

## 10. Decisiones

- Desvío del enunciado o decisión con impacto en seguridad o datos: ADR en `docs/adr/` (enunciado,
  decisión, por qué, consecuencias, cómo se comprueba) y fila en «Diferencias con el enunciado» del
  README. Un ADR no se edita; se agrega otro que lo reemplaza.
- Decisión técnica de alcance local: fila en esta tabla con su motivo.

| ID   | Decisión                                                                                    |
| ---- | ------------------------------------------------------------------------------------------- |
| D-01 | ORM: Prisma. Migraciones declarativas y cliente tipado; descartado TypeORM.                 |
| D-02 | Hexagonal en `products`, `auth`, `users` y `load` (tienen reglas). `catalog` y `health` son |
|      | servicios simples: no tienen reglas y la arquitectura completa costaría más de lo           |
|      | que ahorra.                                                                                 |
| D-03 | Identificadores en inglés (NestJS, Prisma y el contrato ya lo son). Commits,                |
|      | documentación y mensajes al usuario en español (el PDF y el evaluador).                     |
| D-04 | `id` de producto: entero autoincremental. El PDF usa `/products/:id` y «un Id que no        |
|      | existe → 404»; un UUID no aporta y complica las pruebas a mano.                             |
| D-05 | Idempotencia de la carga por `upc_code`; `source_id` solo informativo (el CSV repite        |
|      | el Id 2 y el Id 50).                                                                        |
| D-06 | Listados paginados con búsqueda y orden en la API (sección 6, diseño 010).                  |
| D-08 | La API corre con `npm run start:dev` o en el compose con el perfil `api` (`/health` como    |
|      | healthcheck); sin el perfil, el compose levanta solo la base, como se recibió.              |
| D-07 | Comandos de consola (`db:load`, `user:reset-password`) como `interfaces/cli/` dentro        |
|      | del módulo dueño, invocando el mismo caso de uso que usaría un controlador.                 |

## 11. Ramas, commits y entrega

- `main` siempre funcional. Ramas cortas `feature/<hu>-<tema>` (`feature/hu-02-products-crud`).
- Sin force push sobre `main`. Nunca un único commit con todo.
- Conventional Commits con alcance: `feat(products): …`, `feat(auth): …`, `fix(load): …`, `test: …`,
  `docs: …`, `chore: …`. Cada commit deja el proyecto compilando y cita la HU cuando aplica:
  `feat(products): crear POST /products con validación (HU-02)`.
- Un `feat` o `fix` actualiza `CHANGELOG.md` en el mismo commit.
- Nunca credenciales reales. Las de prueba son las del PDF.
- Push con margen antes de las 10:00 p. m. (hora de El Salvador). Etiqueta `v1.0.0` en el commit
  entregado; `[Unreleased]` pasa a `[1.0.0]` con la fecha.

## 12. Uso de IA

- Carpeta `ia/` obligatoria en la raíz del repositorio: `README.md` (herramientas y cómo se usaron),
  `prompts/` (incluido el prompt de esta gobernanza), `planes/` (el plan de arquitectura de este
  proyecto se guarda antes de codificar) y `decisiones.md`.
- Por cada aporte de la IA: qué se aceptó, se modificó o se descartó, y por qué.
- `AGENTS.md` en este proyecto con las reglas esenciales y el enlace a esta gobernanza.

## 13. Documentación

Regla: la gobernanza define la regla, el ADR justifica el desvío, el README lo explica y lo hace
probable, el CHANGELOG cuenta qué cambió y `CONTEXT.md` (raíz) fija el vocabulario. Un dato no se
escribe en dos lugares; se enlaza.

| Archivo              | Contenido                                                                 |
| -------------------- | ------------------------------------------------------------------------- |
| `README.md`          | Requisitos; levantar BD (y Adminer) y API; carga inicial y su resumen;    |
|                      | variables; credenciales y login con curl; comandos de prueba y lint;      |
|                      | tabla de endpoints y enlace a `/docs`; «Arquitectura» (diagrama de capas, |
|                      | tabla Puerto \| Adaptador \| Para qué, recorrido de `POST /products`);    |
|                      | «Cómo agregar un campo o un endpoint»; «Diferencias con el enunciado»     |
|                      | (enunciado, implementado, ADR, cómo probar); «Supuestos y decisiones».    |
| `CHANGELOG.md`       | Keep a Changelog, SemVer; `[Unreleased]` con Agregado, Cambiado,          |
|                      | Corregido y Seguridad; una línea por entrada, en lenguaje de usuario, con |
|                      | la HU entre paréntesis.                                                   |
| `docs/GOVERNANCE.md` | Este documento.                                                           |
| `docs/adr/`          | Un ADR por desvío del enunciado o decisión relevante, con índice.         |
| `AGENTS.md`          | Stack, arquitectura, convenciones, comandos, qué no tocar, enlace aquí.   |

## 14. Referencias

- Enunciado: `paquete_candidato/PruebaTecnica_Productos_UPC.pdf` y su paquete (CSV, compose,
  `.env.example`, README).
- [NestJS](https://docs.nestjs.com/) · [Prisma](https://www.prisma.io/docs)
- [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) ·
  [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) ·
  [ADR](https://adr.github.io/)
