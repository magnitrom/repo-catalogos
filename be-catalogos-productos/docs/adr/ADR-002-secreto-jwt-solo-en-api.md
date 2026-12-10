# ADR-002 · El secreto JWT vive solo en la API

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-03

## Enunciado

El Front envía `JWT_SECRET` en el header `X-Jwt-Secret` en cada petición y la API firma y valida con
el secreto que recibe. Se sugiere `NEXT_PUBLIC_JWT_SECRET`.

## Decisión

El secreto vive solo en la variable `JWT_SECRET` del servidor. El Front no lo conoce, no lo envía y
no existe `NEXT_PUBLIC_JWT_SECRET`. Si llega el header `X-Jwt-Secret`, la API lo ignora.

## Por qué

Todo lo que lleva `NEXT_PUBLIC_` queda en el bundle público. Cualquiera podría leer el secreto y
firmarse un token de admin. Si la API firma con lo que recibe, cualquiera elige el secreto.

## Consecuencias en la API

- `JwtTokenService` firma y valida solo con `JWT_SECRET` de la configuración.
- El guard no lee `X-Jwt-Secret`.

## Petición equivalente

```bash
# Un header X-Jwt-Secret con cualquier valor no cambia el resultado:
curl -i http://localhost:3000/products -H 'X-Jwt-Secret: otro' \
  -H 'Authorization: Bearer <token>'
```
