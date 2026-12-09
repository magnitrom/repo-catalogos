# AGENTS.md · fe-catalogos-productos

Reglas esenciales para cualquier agente o persona que toque este proyecto. La regla completa está en
[`docs/GOVERNANCE.md`](docs/GOVERNANCE.md); ante duda, manda la gobernanza.

## Stack

Node.js 22 LTS, npm, Next.js (App Router), React, TypeScript estricto. Puerto 3001. Consume el
contrato de la API (`/docs` del backend). Fechas UTC ISO 8601 hacia la API; legibles en pantalla.

## Estructura

`app/` (rutas y layouts, sin `fetch`) → `components/products/` y `components/ui/` → `lib/api/`
(único cliente HTTP, con `credentials: 'include'`), `lib/contracts/` (esquemas Zod del contrato),
`lib/session/` (único acceso al almacenamiento: solo rol y nombre, nunca un token),
`lib/validation/` (esquemas de formulario), `hooks/`. Capas simples, sin hexagonal. Toda librería
externa (salvo React y Next) se usa a través de un módulo de `lib/`.

## Convenciones

- Componentes `PascalCase.tsx`, hooks `useCamelCase.ts`, módulos de `lib/` kebab-case.
- Identificadores en inglés; textos de pantalla, documentación y commits en español.
- CSS Modules con variables en `app/globals.css`. Formularios con `react-hook-form` + Zod.
- `"use client"` solo en pantallas que lo necesitan (login y productos).
- Cada pantalla maneja cargando, vacío, error y éxito. Usable en 375 px.
- Conventional Commits con alcance y HU: `feat(front): … (HU-02)`. `feat`/`fix` actualizan
  `CHANGELOG.md` en el mismo commit.

## Comandos

`npm run dev` (puerto 3001) · `npm run build` · `npm run start` · `npm run lint` · `npm test`

## Qué no tocar sin leer la sección 8 de la gobernanza

`lib/session/`, `lib/api/` y el manejo de roles. Nunca secretos en `NEXT_PUBLIC_`; no existe
`NEXT_PUBLIC_JWT_SECRET`. El token va en cookie httpOnly: el Front nunca lo lee. Las diferencias con
el enunciado ya están decididas en [`docs/adr/`](docs/adr/README.md); no se reabren sin un ADR
nuevo.

## Documentación que cambia con el código

`README.md` (incluidas «Diferencias con el enunciado» y «Supuestos y decisiones») y `CHANGELOG.md`.
La carpeta `ia/` de la raíz registra cada aporte de IA: aceptado, modificado o descartado, y por
qué.
