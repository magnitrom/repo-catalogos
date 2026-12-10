# ADR-003 · El token expira

**Fecha:** 2026-12-09 · **Estado:** Reemplazada por ADR-019 · **Proyectos:** Ambos · **HU:** HU-03

## Enunciado

El token no expira, para que el usuario no tenga que volver a iniciar sesión.

## Decisión

El token expira según `JWT_EXPIRES_IN` (`8h` por defecto, una jornada). Al vencer, la API responde
401 y el Front vuelve al login con un mensaje.

## Por qué

Un token sin expiración que se roba vale para siempre.

## Consecuencias en la API

- `JwtTokenService` firma con `expiresIn` de la configuración.
- 401 con `message` «La sesión expiró. Inicia sesión de nuevo.» cuando el token venció.

## Petición equivalente

```bash
# Con JWT_EXPIRES_IN=5s en .env, esperar y repetir:
curl -i http://localhost:3000/products -H 'Authorization: Bearer <token>'   # 401
```
