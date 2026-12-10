# ADR-020 · Restablecer contraseña con temporal de cambio obligatorio

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-03

## Enunciado

Soporte debe poder leer las contraseñas de la base para ayudar a quien la olvida.

## Decisión

Las contraseñas se guardan con hash (ADR-006); soporte restablece en lugar de leer. Restablecer
genera una temporal aleatoria de 16 caracteres (sin caracteres ambiguos, en grupos de 4), guarda su
hash, marca `must_change_password` y cierra todas las sesiones del usuario. La temporal se muestra
una sola vez. Con la marca activa, el usuario solo puede usar `/auth/me`, `/auth/refresh`,
`/auth/logout` y `/auth/change-password`; el resto responde 403 hasta que la cambie.

Dos vías con el mismo caso de uso: `POST /auth/users/:username/reset-password` (permiso
`users:reset-password`, exclusivo de admin; no sobre uno mismo) y `npm run user:reset-password --
<usuario>` (soporte con acceso al servidor; sirve también si el único admin olvida la suya). Crear un
usuario por la API sigue el mismo camino: nace con una temporal.

## Por qué

- Quien restablece o crea la cuenta conoce la temporal, pero no la definitiva.
- Cerrar las sesiones al restablecer corta a quien estuviera usando la cuenta.
- Política de la nueva: de 8 a 72 caracteres (72 bytes es el límite de bcrypt), al menos una letra y
  un dígito, distinta de la actual.

## Consecuencias en la API

- Columna `users.must_change_password`; `User` suma `mustChangePassword`.
- `POST /auth/change-password` (204) cierra las demás sesiones y deja viva la actual. Contraseña
  actual incorrecta → 400, no 401, para no cerrar la sesión del Front.
- 403 «Debes cambiar tu contraseña temporal antes de continuar».

## Petición equivalente

```bash
npm run user:reset-password -- manager@prueba.local   # imprime la temporal una vez
# Entrar con la temporal: /auth/me responde con "mustChangePassword": true y /roles responde 403
curl -b c.txt -X POST http://localhost:3000/auth/change-password \
  -H 'Content-Type: application/json' \
  -d '{"currentPassword":"<temporal>","newPassword":"NuevaClave2026"}'   # 204
```
