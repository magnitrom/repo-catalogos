# ADR-003 · El token expira

**Fecha:** 2026-12-09 · **Estado:** Reemplazada por ADR-019 · **Proyectos:** Ambos · **HU:** HU-03

## Enunciado

El token no expira, para que el usuario no tenga que volver a iniciar sesión.

## Decisión

El token expira según `JWT_EXPIRES_IN` (`8h` por defecto, una jornada). Al vencer, la API responde
401 y el Front vuelve al login con un mensaje.

## Por qué

Un token sin expiración que se roba vale para siempre.

## Consecuencias en el Front

- `lib/api` detecta el 401, borra la sesión local y redirige a `/login` con el mensaje.

## Cómo se comprueba

Con `JWT_EXPIRES_IN=1m` en la API: iniciar sesión, esperar un minuto y abrir el listado. Vuelve al
login con el aviso.
