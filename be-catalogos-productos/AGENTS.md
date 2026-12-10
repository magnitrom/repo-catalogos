# AGENTS.md · be-catalogos-productos

Reglas esenciales para cualquier agente o persona que toque este proyecto. La regla completa está en
[`docs/GOVERNANCE.md`](docs/GOVERNANCE.md); ante duda, manda la gobernanza.

## Stack

Node.js 22 LTS, npm, NestJS, TypeScript estricto, PostgreSQL 16 (compose de la raíz), Prisma.
Puerto 3000. UTC en todo. Contrato en OpenAPI (`/docs`).

## Arquitectura

Hexagonal por módulo (`auth`, `products`, `load`): `domain/` → `application/` (casos de uso y
puertos) → `infrastructure/` (adaptadores) → `interfaces/http/` y `interfaces/cli/`. `catalog` y
`health` son servicios simples. `domain/` y `application/` no importan NestJS, Prisma, HTTP, JWT ni
CSV. Toda librería entra por puerto y adaptador.

## Convenciones

- Archivos kebab-case con sufijo de rol (`create-product.use-case.ts`, `roles.guard.ts`).
- Sin literales sueltos: valores de dominio en `src/common/enums`, patrones y parámetros en
  `src/common/constants`, textos en `src/common/messages` (gobernanza 4.2).
- Identificadores en inglés; commits, documentación y mensajes al usuario en español.
- JSON en camelCase; fechas UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ`; `upcCode` texto de 12 dígitos.
- Tablas plural snake_case; restricciones con nombre; esquema solo por migraciones.
- Un formato de error: `{ statusCode, error, message, requestId, details? }`.
- Token en cookie httpOnly o `Authorization: Bearer`; nunca en body ni URL.
- Conventional Commits con alcance y HU: `feat(products): … (HU-02)`. `feat`/`fix` actualizan
  `CHANGELOG.md` en el mismo commit.

## Comandos

`npm run start:dev` · `npm run build` · `npm run lint` · `npm test` · `npm run test:e2e` ·
`npm run db:migrate` · `npm run db:load` · `npm run user:reset-password -- <usuario>`

## Qué no tocar sin leer la sección 8 de la gobernanza

`src/auth/`, guards, `src/common/` (filtro de excepciones), `prisma/migrations/`, `src/load/`. Las
diferencias con el enunciado ya están decididas en [`docs/adr/`](docs/adr/README.md): login por
POST, cookie httpOnly, token con expiración, bcrypt, DELETE, sin endpoint de carga, UPC como texto,
auditoría del servidor, cuarentena en la carga. No se reabren sin un ADR nuevo.

## Documentación que cambia con el código

`README.md` (incluidas «Diferencias con el enunciado» y «Supuestos y decisiones»), `CHANGELOG.md`,
OpenAPI. La carpeta `ia/` de la raíz registra cada aporte de IA: aceptado, modificado o descartado,
y por qué.
