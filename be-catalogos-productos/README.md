# be-catalogos-productos

API del Catálogo de Productos UPC. NestJS, TypeScript, PostgreSQL y Prisma. Reglas en
[`docs/GOVERNANCE.md`](docs/GOVERNANCE.md); decisiones en [`docs/adr/`](docs/adr/README.md).

> Las secciones Credenciales, Endpoints, Arquitectura y Cómo agregar un campo se completan con
> HU-02 y HU-03.

## Requisitos

- Node.js 22 LTS o superior y npm.
- PostgreSQL 16 levantado con el `docker-compose.yml` de la raíz del repositorio.

## Cómo levantar

```bash
cp .env.example .env         # ajustar DATABASE_URL si POSTGRES_PORT no es 5432
npm install                  # genera también el cliente de Prisma
npm run db:migrate           # crea las tablas
npm run db:load              # carga inicial del CSV
npm run start:dev            # http://localhost:3000
curl http://localhost:3000/health
# {"status":"ok","api":"ok","database":"ok"}; 503 con "database":"error" si la base no responde
```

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

## Variables de entorno

| Variable               | Ejemplo                                                      | Uso                                           |
| ---------------------- | ------------------------------------------------------------ | --------------------------------------------- |
| `DATABASE_URL`         | `postgresql://prueba:prueba123@localhost:5432/productos_upc` | Conexión a PostgreSQL                         |
| `PORT`                 | `3000`                                                       | Puerto de la API                              |
| `JWT_SECRET`           | —                                                            | Firma de los tokens; solo en el servidor      |
| `JWT_EXPIRES_IN`       | `15m`                                                        | Vida del access token                         |
| `REFRESH_EXPIRES_IN`   | `7d`                                                         | Vida del refresh token                        |
| `COOKIE_SECURE`        | `false`                                                      | Atributo `Secure` de las cookies              |
| `CORS_ORIGIN`          | `http://localhost:3001`                                      | Único origen permitido, con credenciales      |
| `EXPOSE_ERROR_DETAILS` | `false`                                                      | Detalle técnico en los errores; solo en local |
| `CSV_PATH`             | `../data/productos.csv`                                      | Fuente de la carga inicial                    |
| `LOG_LEVEL`            | `log`                                                        | `error`, `warn`, `log` o `debug`              |

La API no arranca si falta alguna o tiene un formato inválido, y el mensaje nombra cuáles.

## Pruebas

```bash
npm test                     # unitarias: política de importación, lectura del CSV, carga completa
npm run test:e2e             # requiere la base del compose levantada
npm run lint
```

## Diferencias con el enunciado

Criterio: prevalecen las buenas prácticas. Cada diferencia tiene su ADR con el porqué y la petición
equivalente completa.

| #   | Enunciado                              | Implementado                                      | ADR                                                     | Probar con                                                                                                                        |
| --- | -------------------------------------- | ------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `GET /auth/login?username=&password=`  | `POST /auth/login` con body JSON                  | [001](docs/adr/ADR-001-login-por-post.md)               | `curl -X POST :3000/auth/login -H 'Content-Type: application/json' -d '{"username":"admin@prueba.local","password":"Admin123!"}'` |
| 2   | Secreto JWT enviado en `X-Jwt-Secret`  | Solo `JWT_SECRET` del servidor; header ignorado   | [002](docs/adr/ADR-002-secreto-jwt-solo-en-api.md)      | El header con cualquier valor no cambia la respuesta                                                                              |
| 3   | Token sin expiración                   | Expira a las 8h (`JWT_EXPIRES_IN`); 401 al vencer | [003](docs/adr/ADR-003-token-con-expiracion.md)         | Con `JWT_EXPIRES_IN=5s`, esperar y repetir un GET                                                                                 |
| 4   | Token en `localStorage`                | Cookie httpOnly + `POST /auth/logout`             | [004](docs/adr/ADR-004-token-en-cookie-httponly.md)     | `curl -c c.txt -X POST :3000/auth/login …` y luego `curl -b c.txt :3000/products`                                                 |
| 5   | Token en el body en escrituras         | Cookie o `Authorization: Bearer` en todo método   | [005](docs/adr/ADR-005-token-en-cookie-o-bearer.md)     | `curl -X POST :3000/products -H 'Authorization: Bearer <token>' …`                                                                |
| 6   | Contraseñas legibles por soporte       | bcrypt y `npm run user:reset-password`            | [006](docs/adr/ADR-006-contrasenas-con-hash.md)         | `npm run user:reset-password -- manager@prueba.local`                                                                             |
| 7   | 401 distingue usuario de contraseña    | Un solo mensaje                                   | [007](docs/adr/ADR-007-login-invalido-mensaje-unico.md) | Login con usuario inexistente y con contraseña mala: mismo `message`                                                              |
| 8   | Errores con detalle técnico completo   | Genérico + `requestId`; detalle en log            | [008](docs/adr/ADR-008-errores-sin-detalle-interno.md)  | Buscar el `requestId` de la respuesta en el log                                                                                   |
| 9   | CORS abierto                           | Solo `CORS_ORIGIN`                                | [009](docs/adr/ADR-009-cors-restringido.md)             | `curl -i :3000/health -H 'Origin: http://evil.local'`                                                                             |
| 10  | `GET /products/:id/delete`             | `DELETE /products/:id`                            | [010](docs/adr/ADR-010-eliminar-con-delete.md)          | `curl -X DELETE :3000/products/1 -H 'Authorization: Bearer <token>'`                                                              |
| 11  | `.env` en el repositorio               | Solo `.env.example`                               | [011](docs/adr/ADR-011-env-no-versionado.md)            | `cp .env.example .env`                                                                                                            |
| 12  | `POST /load` sin token                 | Sin endpoint; `npm run db:load`                   | [012](docs/adr/ADR-012-carga-solo-por-cli.md)           | `npm run db:load`                                                                                                                 |
| 13  | `UpcCode` numérico                     | Texto de 12 dígitos                               | [013](docs/adr/ADR-013-upccode-como-texto.md)           | El producto 102 del CSV conserva `010433218194`                                                                                   |
| 14  | Auditoría enviada por el Front         | La fija el servidor                               | [014](docs/adr/ADR-014-auditoria-desde-el-servidor.md)  | Enviar `addedBy` falso: la respuesta trae el usuario del token                                                                    |
| 15  | Unicidad verificada en el Front        | Restricción única y 409                           | [015](docs/adr/ADR-015-unicidad-upc-en-la-api.md)       | Crear dos veces el mismo `upcCode`: 409                                                                                           |
| 16  | Cargar todas las filas tal como vienen | Cuarentena con resumen y reporte                  | [016](docs/adr/ADR-016-carga-con-cuarentena.md)         | `npm run db:load` dos veces: mismos conteos; reporte en `reports/`                                                                |

## Supuestos y decisiones

Las decisiones técnicas de alcance local están en la sección 10 de la gobernanza (D-01 a D-08). Las
que se tomen durante la implementación se agregan aquí con fecha, motivo y alternativa descartada.

| Fecha      | Decisión                                                                                         | Motivo                                                                                            | Alternativa descartada                                          |
| ---------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 2026-12-09 | `@nestjs/config` fijado en 4.0.4                                                                 | La línea 12 se publica solo como ESM y el proyecto es CommonJS (Nest 11); Jest no la carga        | Migrar el proyecto a ESM o transformar `node_modules` en Jest   |
| 2026-12-09 | `test:e2e` corre Jest con `--experimental-vm-modules`                                            | Prisma 7 carga su motor de consultas con `import()` dinámico, que Jest solo admite con esa opción | Simular la base en los e2e: dejaría sin probar la conexión real |
| 2026-12-09 | Valores de dominio, parámetros y textos centralizados en `src/common/{enums,constants,messages}` | Un solo lugar para cambiar un texto o un valor; los motivos se agrupan por código y no por texto  | Constantes locales en cada archivo                              |
| 2026-12-09 | La regla de capas se aplica con `no-restricted-imports` de ESLint                                | Cubre las dos reglas que importan (dominio y aplicación sin infraestructura) sin otra dependencia | `eslint-plugin-boundaries`, que la gobernanza mencionaba        |
| 2026-12-09 | Un producto que ya existe por su UPC no se toca en la carga; uno borrado por la API reaparece    | No pisar en silencio las ediciones hechas desde la aplicación; el CSV es la fuente oficial        | Actualizar desde el CSV en cada carga                           |
