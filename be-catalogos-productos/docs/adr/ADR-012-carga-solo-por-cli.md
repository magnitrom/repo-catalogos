# ADR-012 · Carga inicial solo por comando

**Fecha:** 2026-12-09 · **Estado:** Aceptada, complementada por ADR-023 · **Proyectos:** BE ·
**HU:** HU-01

## Enunciado

`POST /load` ejecuta la carga inicial y debe poder ejecutarse sin token para facilitar la
instalación.

## Decisión

Sin endpoint HTTP. La carga se ejecuta solo con `npm run db:load` (CLI, idempotente).

## Por qué

Un endpoint público permitiría a cualquiera dispararla. Exigir token tampoco sirve: la carga es la
que crea los usuarios, así que no habría con quién autenticarse.

## Consecuencias en la API

- `src/load/interfaces/cli/load.command.ts` ejecuta `LoadCatalog` y muestra el resumen.
- No existe `LoadController`. La carga por la web con sesión (`/imports`) la agrega ADR-023.

## Petición equivalente

```bash
npm run db:load
curl -i -X POST http://localhost:3000/load   # 404
```
