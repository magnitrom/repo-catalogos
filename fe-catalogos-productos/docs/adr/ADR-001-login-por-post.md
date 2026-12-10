# ADR-001 · Login por POST con credenciales en el body

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-03

## Enunciado

`GET /auth/login?username=@username&password=@password` devuelve `{ accessToken }`.

## Decisión

`POST /auth/login` con `{ username, password }` en el body JSON. No existe la ruta GET.

## Por qué

El login por GET deja usuario y contraseña en los logs del servidor, en proxies y en el historial
del navegador.

## Consecuencias en el Front

- `lib/api/auth.ts` envía las credenciales en el body; nunca en la URL.

## Cómo se comprueba

Pantalla de login: usuario y contraseña, botón «Entrar». La URL del navegador no cambia con las
credenciales.
