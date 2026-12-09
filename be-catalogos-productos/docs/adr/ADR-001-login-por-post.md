# ADR-001 · Login por POST con credenciales en el body

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-03

## Enunciado

`GET /auth/login?username=@username&password=@password` devuelve `{ accessToken }`.

## Decisión

`POST /auth/login` con `{ username, password }` en el body JSON. No existe la ruta GET.

## Por qué

El login por GET deja usuario y contraseña en los logs del servidor, en proxies y en el historial
del navegador.

## Consecuencias en la API

- El controlador de `auth` expone solo `POST /auth/login`.
- La query string de `/auth/login` nunca se registra en logs.

## Petición equivalente

```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'
```
