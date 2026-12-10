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

## Consecuencias en la API

- `POST /auth/login` responde
  `Set-Cookie: access_token=…; HttpOnly; SameSite=Strict; Path=/; Max-Age=<segundos>` y además
  `{ accessToken, user: { username, role } }` para clientes sin cookies.
- El guard lee primero la cookie y, si no está, `Authorization: Bearer`.
- `POST /auth/logout` responde la cookie con `Max-Age=0`.
- Dependencia `cookie-parser`.

## Petición equivalente

```bash
curl -i -c cookies.txt -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'
curl -i -b cookies.txt http://localhost:3000/products
```
