# ADR-004 · Token en cookie httpOnly

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-03

## Enunciado

El token debe guardarse en el `localStorage` del Front para mantener la sesión entre recargas.

## Decisión

La API entrega el token en una cookie `httpOnly`, `SameSite=Strict`, `Secure` en producción
(`COOKIE_SECURE`), con la misma duración que el token. El Front no lo lee ni lo guarda: usa `fetch`
con `credentials: 'include'`. El Front guarda solo rol y nombre para la interfaz.
`POST /auth/logout` borra la cookie.

## Por qué

`localStorage` queda al alcance de cualquier script inyectado (XSS). Una cookie `httpOnly` no es
legible desde JavaScript. Rol y nombre no sirven para autenticarse.

## Consecuencias en el Front

- `lib/session` guarda solo `{ username, role }` en `localStorage`; nunca el token.
- `lib/api` usa `credentials: 'include'` en toda petición.
- Logout: `POST /auth/logout` y borrado de la sesión local.

## Cómo se comprueba

Tras el login, en Aplicación → Cookies aparece `access_token` marcada HttpOnly; en `localStorage`
solo rol y nombre.
