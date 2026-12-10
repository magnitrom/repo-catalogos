# ADR-019 · Access corto y sesiones con refresh rotado

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-03 · **Reemplaza
a:** ADR-003

## Enunciado

El token no expira, para que el usuario no tenga que volver a iniciar sesión.

## Decisión

La API crea una sesión de 7 días desde el login, que no se extiende. El access token vence a los 15
minutos; la cookie `refresh_token` obtiene uno nuevo y rota en cada uso. Reusar un refresh ya rotado
cierra la sesión. Las dos cookies son `httpOnly` y duran lo que la sesión.

## Por qué

Un token sin expiración, o de una jornada, vale para quien lo robe hasta que vence. Con la sesión en
la base, logout, desactivar o restablecer la contraseña cortan el acceso en la petición siguiente.

## Consecuencias en el Front

- Ante un 401, `lib/api` llama una sola vez a `POST /auth/refresh` (un solo refresh en vuelo por
  pestaña aunque fallen varias peticiones a la vez) y reintenta la original. Si el refresh da 401,
  reintenta una vez la original: otra pestaña pudo renovar a la vez y las cookies ya son las nuevas
  (la API no cierra la sesión por un reuso dentro de 10 segundos). Si vuelve a dar 401, borra el
  estado local y va a `/login` con «La sesión expiró».
- Al recargar la página, un 401 de `/auth/me` sigue el mismo camino: refresh antes de ir al login.
- Logout llama a `POST /auth/logout` aunque la sesión parezca vencida: es público y revoca la sesión
  en la API.
- Un 429 en login muestra el mensaje de la API y no reintenta solo.

## Cómo se comprueba

Con `JWT_EXPIRES_IN=1m` en la API: iniciar sesión, esperar un minuto y abrir el listado. La petición
recibe 401, el Front refresca en silencio y la pantalla carga. Con dos pestañas abiertas, ambas
siguen funcionando tras el refresh.
