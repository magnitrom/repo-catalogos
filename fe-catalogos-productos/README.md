# fe-catalogos-productos

Front del Catálogo de Productos UPC. Next.js (App Router), React y TypeScript. Reglas en
[`docs/GOVERNANCE.md`](docs/GOVERNANCE.md); decisiones en [`docs/adr/`](docs/adr/README.md).

> En construcción. Las secciones Requisitos, Cómo levantarlo, Variables, Pantallas por rol,
> Credenciales, Arquitectura y Cómo agregar una pantalla se completan con cada HU.

## Diferencias con el enunciado

Criterio: prevalecen las buenas prácticas. Cada diferencia tiene su ADR con el porqué y cómo se
comprueba en pantalla.

| #   | Enunciado                                   | Implementado                                       | ADR                                                                                                                          | Comprobar                                                               |
| --- | ------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | Login por GET con credenciales en la URL    | `POST /auth/login` con body JSON                   | [001](docs/adr/ADR-001-login-por-post.md)                                                                                    | La URL no cambia al iniciar sesión                                      |
| 2   | `NEXT_PUBLIC_JWT_SECRET` y `X-Jwt-Secret`   | No existen                                         | [002](docs/adr/ADR-002-secreto-jwt-solo-en-api.md)                                                                           | En la pestaña Red no hay header `X-Jwt-Secret`                          |
| 3   | Token sin expiración                        | Al vencer, vuelta al login con mensaje             | [003](docs/adr/ADR-003-token-con-expiracion.md)                                                                              | Con `JWT_EXPIRES_IN=1m` en la API, esperar y abrir el listado           |
| 4   | Token en `localStorage`                     | Cookie httpOnly; solo rol y nombre en el navegador | [004](docs/adr/ADR-004-token-en-cookie-httponly.md)                                                                          | Aplicación → Cookies: `access_token` HttpOnly; `localStorage` sin token |
| 5   | Token en el body en escrituras              | Nunca; el navegador envía la cookie                | [005](docs/adr/ADR-005-token-en-cookie-o-bearer.md)                                                                          | El body de crear o editar solo lleva campos del producto                |
| 10  | Eliminar con GET desde un enlace            | Botón → confirmación → `DELETE`                    | [010](docs/adr/ADR-010-eliminar-con-delete.md)                                                                               | «Eliminar» abre un diálogo; al confirmar, la fila desaparece            |
| 11  | `.env` en el repositorio                    | Solo `.env.example`                                | [011](docs/adr/ADR-011-env-no-versionado.md)                                                                                 | `cp .env.example .env`                                                  |
| 14  | Auditoría enviada por el Front              | Solo lectura; no se envía                          | [022](docs/adr/ADR-022-auditoria-enviada-se-rechaza.md) (reemplaza a [014](docs/adr/ADR-014-auditoria-desde-el-servidor.md)) | En edición, fechas y usuarios aparecen deshabilitados                   |
| 15  | Unicidad verificada con el listado completo | Se muestra el 409 de la API bajo `upcCode`         | [015](docs/adr/ADR-015-unicidad-upc-en-la-api.md)                                                                            | Crear un producto con un UPC existente: error bajo el campo             |

## Supuestos y decisiones

Las decisiones técnicas de alcance local están en la sección 10 de la gobernanza (D-01 a D-06). Las
que se tomen durante la implementación se agregan aquí con fecha, motivo y alternativa descartada.
