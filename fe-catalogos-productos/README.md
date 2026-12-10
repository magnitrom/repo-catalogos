# fe-catalogos-productos

Front del Catálogo de Productos UPC. Next.js (App Router), React y TypeScript. Reglas en
[`docs/GOVERNANCE.md`](docs/GOVERNANCE.md); decisiones en [`docs/adr/`](docs/adr/README.md).

## Requisitos

Node.js 22 LTS y npm. La API (`be-catalogos-productos`) en marcha en `http://localhost:3000`, con
su base migrada y cargada (ver su [README](../be-catalogos-productos/README.md)).

Esta sección cubre solo el Front. Para levantar todo en orden (base, API, carga inicial y Front),
ver el [README de la raíz](../README.md); con más detalle y problemas frecuentes, la
[guía local](../DESPLIEGUE.md).

## Cómo levantarlo

```bash
cp .env.example .env # antes de arrancar: Next lee las variables al iniciar
npm install
npm run dev          # http://localhost:3001
```

Abrir `http://localhost:3001`: sin sesión lleva al inicio de sesión.

## Variables

Se configuran en `.env` (copia de `.env.example`) **antes** de `npm run dev`. Las `NEXT_PUBLIC_`
se leen al arrancar y quedan fijas al compilar: si se cambia una, hay que reiniciar `npm run dev`
o volver a ejecutar `npm run build`.

| Variable                     | Valor en `.env.example` | Para qué                                                                         |
| ---------------------------- | ----------------------- | -------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`        | `http://localhost:3000` | URL de la API.                                                                   |
| `NEXT_PUBLIC_CATALOG_SOURCE` | `api`                   | Catálogo y productos desde la base; `mock` usa los datos de maquetación (D-10).  |
| `NEXT_PUBLIC_IMPORTS_SOURCE` | `mock`                  | Carga masiva simulada en el navegador; `api` con una API que publique `/imports` |
|                              |                         | (contrato 1.4).                                                                  |
| `PORT`                       | `3001`                  | Puerto del Front.                                                                |

Autenticación, usuarios y roles siempre van contra la API.

## Credenciales de prueba

| Rol           | Correo                 | Contraseña    |
| ------------- | ---------------------- | ------------- |
| Administrador | `admin@prueba.local`   | `Admin123!`   |
| Gerencia      | `manager@prueba.local` | `Manager123!` |

## Pantallas por rol

| Pantalla             | Administrador                                | Gerencia       |
| -------------------- | -------------------------------------------- | -------------- |
| Catálogo y productos | Consultar, crear, editar y eliminar          | Solo consultar |
| Usuarios             | Alta, cambio de rol, desactivar, restablecer | No aparece     |
| Roles                | Crear, editar y eliminar roles propios       | No aparece     |
| Cambiar contraseña   | Desde el menú de la cuenta                   | Igual          |

Una cuenta con contraseña temporal entra directo a «Cambiar contraseña» y no ve nada más hasta
guardarla.

## Arquitectura

- `app/`: rutas; páginas de servidor que componen la pantalla de cliente.
- `components/`: diseño atómico (`ui/atoms`, `molecules`, `organisms`) y organismos por dominio.
- `core/<módulo>/`: hexagonal por módulo (D-13). `domain` (modelos), `application` (puerto y
  casos de uso) e `infrastructure` (adaptador HTTP o de maquetación). `core/container.ts` elige
  los adaptadores; `lib/services` los entrega a React con `useServices()`.
- `common/`: enums, constantes (rutas, límites, patrones, entorno), utilidades e i18n. Todos los
  textos están en `common/i18n/messages/es.json` (D-14, D-15).

Recorrido de guardar un producto: `ProductForm` valida con Zod → `products.createProduct` (caso de
uso) → `HttpProductsGateway` o el de maquetación → `HttpClient` (`credentials: 'include'`, refresh
ante 401) → respuesta o `ApiError` → mensaje bajo el campo (400 o 409) o arriba con su código de
seguimiento.

## Diferencias con el enunciado

Criterio: prevalecen las buenas prácticas. Cada diferencia tiene su ADR con el porqué y cómo se
comprueba en pantalla.

| #   | Enunciado                                   | Implementado                               | ADR                                                                                                                          | Comprobar                                                               |
| --- | ------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | Login por GET con credenciales en la URL    | `POST /auth/login` con body JSON           | [001](docs/adr/ADR-001-login-por-post.md)                                                                                    | La URL no cambia al iniciar sesión                                      |
| 2   | `NEXT_PUBLIC_JWT_SECRET` y `X-Jwt-Secret`   | No existen                                 | [002](docs/adr/ADR-002-secreto-jwt-solo-en-api.md)                                                                           | En la pestaña Red no hay header `X-Jwt-Secret`                          |
| 3   | Token sin expiración                        | Al vencer, vuelta al login con mensaje     | [003](docs/adr/ADR-003-token-con-expiracion.md)                                                                              | Con `JWT_EXPIRES_IN=1m` en la API, esperar y abrir el listado           |
| 4   | Token en `localStorage`                     | Cookie httpOnly; rol y permisos en memoria | [004](docs/adr/ADR-004-token-en-cookie-httponly.md)                                                                          | Aplicación → Cookies: `access_token` HttpOnly; `localStorage` sin token |
| 5   | Token en el body en escrituras              | Nunca; el navegador envía la cookie        | [005](docs/adr/ADR-005-token-en-cookie-o-bearer.md)                                                                          | El body de crear o editar solo lleva campos del producto                |
| 10  | Eliminar con GET desde un enlace            | Botón → confirmación → `DELETE`            | [010](docs/adr/ADR-010-eliminar-con-delete.md)                                                                               | «Eliminar» abre un diálogo; al confirmar, la fila desaparece            |
| 11  | `.env` en el repositorio                    | Solo `.env.example`                        | [011](docs/adr/ADR-011-env-no-versionado.md)                                                                                 | `cp .env.example .env`                                                  |
| 14  | Auditoría enviada por el Front              | Solo lectura; no se envía                  | [022](docs/adr/ADR-022-auditoria-enviada-se-rechaza.md) (reemplaza a [014](docs/adr/ADR-014-auditoria-desde-el-servidor.md)) | En edición, fechas y usuarios aparecen deshabilitados                   |
| 15  | Unicidad verificada con el listado completo | Se muestra el 409 de la API bajo `upcCode` | [015](docs/adr/ADR-015-unicidad-upc-en-la-api.md)                                                                            | Crear un producto con un UPC existente: error bajo el campo             |

## Supuestos y decisiones

Las decisiones técnicas de alcance local están en la sección 10 de la gobernanza (D-01 a D-15). Las
que se tomen durante la implementación se agregan aquí con fecha, motivo y alternativa descartada.

- 2026-12-09 · Catálogo y productos con datos de maquetación mientras la API no publique esos
  endpoints; el cambio es una variable de entorno (D-10). Alternativa descartada: esperar a la API
  para maquetar.
- 2026-12-09 · Hexagonal en el consumo de servicios (D-13) en lugar de capas simples (D-01): la
  mezcla de API real y maquetación por módulo lo justifica.
