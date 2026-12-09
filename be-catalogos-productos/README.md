# be-catalogos-productos

API del Catálogo de Productos UPC. NestJS, TypeScript, PostgreSQL y Prisma. Reglas en
[`docs/GOVERNANCE.md`](docs/GOVERNANCE.md); decisiones en [`docs/adr/`](docs/adr/README.md).

> En construcción. Las secciones Requisitos, Cómo levantar, Carga inicial, Variables, Credenciales,
> Endpoints, Arquitectura y Cómo agregar un campo se completan con cada HU.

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

Las decisiones técnicas de alcance local están en la sección 10 de la gobernanza (D-01 a D-07). Las
que se tomen durante la implementación se agregan aquí con fecha, motivo y alternativa descartada.
