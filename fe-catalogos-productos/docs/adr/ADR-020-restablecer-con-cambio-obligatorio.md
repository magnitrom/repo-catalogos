# ADR-020 · Restablecer contraseña con temporal de cambio obligatorio

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-03

## Enunciado

Soporte debe poder leer las contraseñas de la base para ayudar a quien la olvida.

## Decisión

Las contraseñas se guardan con hash; soporte restablece en lugar de leer. La API genera una
contraseña temporal que se muestra una sola vez y marca la cuenta con `mustChangePassword`. Hasta
cambiarla, la API solo responde `/auth/me`, `/auth/refresh`, `/auth/logout` y
`/auth/change-password`; el resto responde 403. Una cuenta creada desde la administración de
usuarios nace igual.

## Por qué

Quien restablece o crea la cuenta conoce la temporal, pero no la definitiva.

## Consecuencias en el Front

- Tras el login o `/auth/me`, si `user.mustChangePassword` es `true`, el Front lleva a la pantalla
  de cambio de contraseña y no deja salir de ella salvo para cerrar sesión.
- La pantalla envía `{ currentPassword, newPassword }` a `POST /auth/change-password`; un 400 se
  muestra en el formulario sin cerrar la sesión.
- La temporal que devuelve el restablecimiento o el alta se muestra una vez, con opción de copiarla,
  y no se guarda.

## Cómo se comprueba

Restablecer la contraseña de `manager@prueba.local` con `npm run user:reset-password` en la API,
entrar con la temporal: el Front pide cambiarla y cualquier otra ruta vuelve a esa pantalla. Tras
cambiarla, el listado carga.
