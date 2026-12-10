# Plan 006 · Diseño de HU-03: autenticación, sesiones y RBAC

- **Fecha:** 2026-12-09
- **Proyecto:** API (`be-catalogos-productos/`)
- **Parte de:** `planes/004-diseno-backend.md`, sección 7. Este documento la detalla y la amplía.
- **Estado:** Aprobado el 2026-12-09

## 1. Intención

Que solo entre quien tiene credenciales, que cada petición se autorice con lo que dice la base en
ese momento (un rol cambiado o un usuario borrado pierden acceso al instante) y que ningún secreto
ni token quede al alcance de los scripts del navegador o de los logs. Que una contraseña
restablecida por soporte deje de ser conocida por soporte en cuanto el usuario vuelve a entrar. El
evaluador debe poder probar cada caso con curl.

## 2. Objetivos, no objetivos y anti-objetivos

| Objetivos                                                                         | No objetivos                                        | Anti-objetivos (fracaso aunque funcione)                          |
| --------------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------- |
| Login, refresh con rotación, logout, `/auth/me`                                   | Alta, baja o edición de usuarios y roles por la API | Un token o una contraseña en el body de una escritura o en un log |
| RBAC leído de la base en cada petición                                            | Recuperación de contraseña por correo               | Un endpoint protegido que responda sin sesión                     |
| Restablecer contraseña por endpoint (admin) y por consola, con cambio obligatorio | Limpieza periódica de sesiones y refresh vencidos   | Distinguir «usuario no existe» de «contraseña mala»               |
| `POST /auth/change-password`                                                      | Bloqueo de cuenta por intentos fallidos             | Una regla de negocio dentro de un guard o un controlador          |
| Límite de intentos de login y refresh por IP                                      |                                                     | Romper las credenciales del enunciado al correr las pruebas       |
| Formato único de error con `requestId` desde esta HU                              |                                                     |                                                                   |

Cambios respecto al diseño 004: «Cambio obligatorio de contraseña» y «Límite de intentos de login»
eran no objetivos; pasan a objetivos por decisión de la persona (opción B) y por propuesta aceptada.

## 3. Restricciones

- ADR 001, 002, 004, 005, 006, 007, 008 y 009. ADR-003 queda reemplazado por ADR-019.
- Gobernanza 4.2: sin literales sueltos; valores en `src/common/enums`, parámetros en
  `src/common/constants`, textos en `src/common/messages`. El dominio y la aplicación no importan
  NestJS, Prisma, JWT ni bcrypt (ESLint lo verifica).
- Contrato `docs/CONTRACT.md`: rutas, cookies, formato de error y mensajes de 401 ya acordados con
  el Front. Lo que cambie aquí se actualiza allí en la misma HU.
- Esquema actual: `users`, `roles`, `permissions`, `role_permissions`, `sessions`, `refresh_tokens`
  ya existen (migración inicial). Lo nuevo va en una migración aparte.
- Las pruebas e2e corren contra la base del compose, ya cargada con `npm run db:load`.

## 4. Enfoques considerados

| Enfoque                                           | Ventaja                                                      | Costo                                                                                                         | Resultado                      |
| ------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| **A · Guards propios + `@nestjs/jwt`, hexagonal** | Flujo a la vista; reglas en casos de uso probados en memoria | ~40 líneas de guard que Passport trae hechas                                                                  | **Elegido por la persona**     |
| B · Passport (`passport-jwt`, `passport-local`)   | Camino de la documentación de NestJS                         | 4 dependencias, extractor propio para cookie + Bearer; RBAC y bloqueo por contraseña temporal en `validate()` | Descartado                     |
| Sesiones de servidor (`express-session`)          | Revocación trivial                                           | El enunciado pide JWT HS256 y el contrato ya se acordó sobre tokens                                           | Descartado antes de compararlo |

## 5. Lo decidido

### 5.1 Contraseña temporal (opción B, decisión de la persona)

- Nueva columna `users.must_change_password boolean not null default false` (migración
  `users_must_change_password`).
- Restablecer (endpoint o consola) genera una contraseña aleatoria, guarda su hash, marca
  `must_change_password = true` y revoca todas las sesiones del usuario.
- Mientras la marca esté activa, el usuario puede iniciar sesión, pero la API solo le responde en
  `GET /auth/me`, `POST /auth/logout`, `POST /auth/refresh` y `POST /auth/change-password`. En el
  resto: **403** «Debes cambiar tu contraseña temporal antes de continuar».
- `POST /auth/change-password` (sesión requerida) con body `{ currentPassword, newPassword }`:
  verifica la actual (si no coincide → 400 con `details` en `currentPassword`, no 401, para no
  cerrar la sesión del Front), aplica la política (5.6), guarda el hash, apaga la marca y revoca las
  **demás** sesiones del usuario (la actual sigue). Responde 204.
- `User` (respuesta de login, refresh y `/auth/me`) suma `mustChangePassword: boolean`. El Front lo
  usa para llevar a la pantalla de cambio.

### 5.2 Tokens y sesiones

- Access token: JWT HS256 firmado con `JWT_SECRET`, vida `JWT_EXPIRES_IN` (15m). Claims: `sub` (id
  del usuario), `sid` (id de la sesión), `iat`, `exp`. **Sin rol ni permisos**: se leen de la base.
- Refresh token: 64 bytes aleatorios en base64url. En la base solo su SHA-256 en hex
  (`refresh_tokens.token_hash`).
- **Vida de la sesión absoluta (decisión de la persona):** la sesión dura `REFRESH_EXPIRES_IN` (7d)
  desde el login. Cada refresh rotado hereda el `expires_at` del que reemplaza; no se extiende. A
  los 7 días hay que iniciar sesión otra vez aunque se use a diario: limita cuánto sirve una cookie
  robada.
- Login crea una sesión y su primer refresh. Refresh: si el token existe, no venció, no está
  revocado y su sesión no está revocada → se revoca, se crea uno nuevo en la misma sesión
  (`replaced_by_id` apunta al nuevo) y se emite un access nuevo. Si el token ya estaba revocado
  (reuso) → se revoca la sesión entera y 401. Desconocido o vencido → 401.
- Todo lo que cambia sesiones o tokens ocurre en una transacción.
- Duraciones `15m`, `8h`, `7d`: la validación de entorno exige el formato `^\d+[smhd]$`; un parser
  en `common` las pasa a milisegundos para el `maxAge` de las cookies y la `expires_at` del refresh.

### 5.3 Cookies

| Cookie          | Valor       | Path            | Max-Age                     |
| --------------- | ----------- | --------------- | --------------------------- |
| `access_token`  | JWT         | `/`             | Lo que le queda a la sesión |
| `refresh_token` | token opaco | `/auth/refresh` | Lo que le queda a la sesión |

**La cookie de access dura lo que la sesión, no lo que el JWT (decisión de la persona):** el JWT de
adentro vence a los 15 minutos, pero el navegador lo sigue enviando. Así el logout siempre encuentra
el `sid` para revocar la sesión, y un JWT vencido produce «La sesión expiró» en lugar de «Inicia
sesión para continuar». El contrato cambia «Dura 15 minutos» por «Dura lo que la sesión (hasta 7
días); el token de adentro vence a los 15 minutos».

Ambas `HttpOnly`, `SameSite=Strict`, `Secure` según `COOKIE_SECURE`. Login y refresh las escriben;
logout las borra con los mismos atributos. Nombres en un `enum` de `common`. Dependencia nueva:
`cookie-parser`.

### 5.4 Endpoints

| Método | Ruta                                   | Acceso                                | Respuesta                                                       |
| ------ | -------------------------------------- | ------------------------------------- | --------------------------------------------------------------- |
| POST   | `/auth/login`                          | Público, límite por IP                | 200 `Session` + cookies; 401 único                              |
| POST   | `/auth/refresh`                        | Cookie `refresh_token`, límite por IP | 200 `Session` + cookies nuevas; 401                             |
| POST   | `/auth/logout`                         | Público (ver abajo)                   | 204, cookies borradas                                           |
| GET    | `/auth/me`                             | Sesión                                | 200 `User`                                                      |
| POST   | `/auth/change-password`                | Sesión                                | 204; 400 con `details`                                          |
| POST   | `/auth/users/:username/reset-password` | `users:reset-password`                | 200 `{ username, temporaryPassword }`; 404; 400 si es uno mismo |

- **Logout es público** para no dejar la cookie de refresh viva cuando el access ya venció: si llega
  un access token con firma válida (aunque esté vencido) se revoca su `sid`; en cualquier caso se
  borran las cookies y responde 204.
- **Restablecer la propia contraseña por endpoint** → 400 «Para cambiar tu propia contraseña usa
  /auth/change-password». La consola sí puede restablecer a cualquiera (es la vía de soporte si el
  único admin olvida la suya).
- Consola: `npm run user:reset-password -- <username>` imprime la temporal una vez; sale con 1 si el
  usuario no existe. Mismo caso de uso que el endpoint.
- El header `X-Jwt-Secret` se ignora (ADR-002); una prueba lo demuestra.

### 5.5 Guards y actor

- **Seguro por defecto:** el guard de sesión es global (`APP_GUARD`); las rutas abiertas se marcan
  con `@Public()` (login, refresh, logout, `/health`).
- Guard de sesión: toma el token de la cookie `access_token` o de `Authorization: Bearer`; verifica
  firma y vencimiento; carga en **una consulta** usuario, rol, permisos y estado de la sesión `sid`.
  Sesión revocada, usuario inexistente o token inválido → 401 «Inicia sesión para continuar»; token
  vencido → 401 «La sesión expiró. Inicia sesión de nuevo». Con `mustChangePassword` y una ruta sin
  `@AllowPendingPasswordChange()` → 403 (5.1). Deja en la petición un `actor`:
  `{ userId, username, role, permissions, sessionId, mustChangePassword }`, leído con
  `@CurrentActor()`.
- Guard de permisos: `@RequirePermission(Permission.X)`; sin el permiso → 403 «No tienes permiso
  para esta acción».
- **Orden de los chequeos (llamada del constructor):** sesión válida → contraseña temporal →
  permiso. Con la marca activa, cualquier ruta no permitida responde `PASSWORD_CHANGE_REQUIRED`,
  tenga o no el permiso: lo primero que el usuario debe hacer es cambiarla, y el Front lo lleva a
  esa pantalla.
- La decisión (¿la sesión vale?, ¿tiene el permiso?, ¿debe cambiar la contraseña?) vive en un caso
  de uso `AuthenticateRequest` del módulo `auth`; el guard solo extrae el token, lo llama y traduce.

### 5.6 Política de contraseñas (llamada del constructor)

Nueva contraseña: 8 a 72 caracteres (72 es el límite de bcrypt), al menos una letra y un dígito,
distinta de la actual. La temporal: 16 caracteres aleatorios de un alfabeto sin ambiguos (sin `0`,
`O`, `1`, `l`, `I`), en grupos de 4 separados por guion, como en el ejemplo del contrato; cumple la
política.

### 5.7 Límite de intentos (llamada del constructor, aceptada)

`@nestjs/throttler` solo en `/auth/login` y `/auth/refresh`: 5 peticiones por minuto por IP. Exceso
→ **429** «Demasiados intentos. Espera un minuto e inténtalo de nuevo» con el formato único de
error. Almacenamiento en memoria (una sola instancia de la API).

### 5.8 Transversal que llega con esta HU (llamada del constructor)

HU-03 es la primera en responder 401/403, así que trae lo que el diseño 004 dejó para HU-02:

- **`requestId`** en un middleware (no interceptor: los guards corren antes que los interceptores y
  un 401 de guard quedaría sin id). Toma `X-Request-Id` si llega con forma de UUID o genera uno; lo
  devuelve en el header de respuesta.
- **Filtro global de errores:** `DomainError` → estado por su `DomainErrorCode` (tabla en `common`);
  `HttpException` (validación, throttler) → formato único; lo demás → 500 «Ocurrió un error
  inesperado» con el detalle al log (ADR-008); `EXPOSE_ERROR_DETAILS=true` agrega `stack`.
- **`ValidationPipe` global:** `whitelist`, `forbidNonWhitelisted`, `transform`; errores → 400 con
  `details: [{ field, message }]`.
- **CORS** con `CORS_ORIGIN` y `credentials: true` (ADR-009).
- **OpenAPI** en `/docs` con los endpoints de auth y la cookie como esquema de seguridad.

### 5.9 Códigos de error nuevos (`DomainErrorCode`)

| Código                     | HTTP | Mensaje                                                     |
| -------------------------- | ---- | ----------------------------------------------------------- |
| `INVALID_CREDENTIALS`      | 401  | Usuario o contraseña incorrectos                            |
| `SESSION_REQUIRED`         | 401  | Inicia sesión para continuar                                |
| `SESSION_EXPIRED`          | 401  | La sesión expiró. Inicia sesión de nuevo                    |
| `PERMISSION_DENIED`        | 403  | No tienes permiso para esta acción                          |
| `PASSWORD_CHANGE_REQUIRED` | 403  | Debes cambiar tu contraseña temporal antes de continuar     |
| `USER_NOT_FOUND`           | 404  | El usuario no existe                                        |
| `INVALID_CURRENT_PASSWORD` | 400  | La contraseña actual no es correcta                         |
| `WEAK_PASSWORD`            | 400  | La nueva contraseña no cumple la política                   |
| `PASSWORD_REUSED`          | 400  | La nueva contraseña debe ser distinta de la actual          |
| `SELF_RESET_NOT_ALLOWED`   | 400  | Para cambiar tu propia contraseña usa /auth/change-password |

Refresh inválido, vencido o reusado usa `SESSION_EXPIRED`. Los textos van a `common/messages`.

### 5.10 Pruebas

- **Unitarias** (adaptadores en memoria, reloj fijo): `Login` (ok, usuario inexistente y contraseña
  mala con el mismo error), `RefreshSession` (rota; reuso revoca la sesión; vencido), `Logout`,
  `AuthenticateRequest` (sin token, vencido, sesión revocada, sin permiso, marca de cambio con y sin
  ruta permitida), `ChangePassword` (actual mala, política, igual a la actual, revoca las demás
  sesiones), `ResetPassword` (marca, revoca todas, uno mismo, inexistente), generador de temporales.
- **e2e** (`test/auth.e2e-spec.ts`): crea en `beforeAll` sus propios usuarios
  `e2e-admin@prueba.local` y `e2e-manager@prueba.local` y los borra en `afterAll`; **nunca toca los
  usuarios del enunciado**. Casos: login con cookies y atributos; 401 único; 401 sin sesión; Bearer;
  `X-Jwt-Secret` ignorado; `/auth/me`; refresh rota y el viejo da 401 y cierra la sesión; logout
  revoca; manager → 403 en reset; reset por admin → temporal solo sirve para `me`/`change-password`;
  tras el cambio, acceso normal; 429 al sexto login en un minuto; formato de error con `requestId`.

### 5.11 Documentación que cambia

- ADR-018 (RBAC en base, rol leído en cada petición), ADR-019 (access corto + refresh rotado con
  sesiones; reemplaza a ADR-003, el índice lo marca), ADR-020 (restablecer por endpoint y consola
  con cambio obligatorio). Espejo en `fe-catalogos-productos/docs/adr/` de 019 y 020.
- Contrato: logout revoca la sesión (no «el refresh token»), `change-password`, `mustChangePassword`
  en `User`, 403 de contraseña temporal, 429, 400 de uno mismo. Versión 1.1.
- README de la API: credenciales, endpoints de auth con curl, filas nuevas en «Diferencias con el
  enunciado» si aplica. CHANGELOG: corregir «expiran a las 8 horas» → 15 minutos con refresh.
- `CONTEXT.md`: Sesión, Refresh token, Contraseña temporal.
- `docs/GOVERNANCE.md` (llamada del constructor; la sección 8 ya está resuelta con los 16 ADR): 4.3
  logout sin token obligatorio y texto del 403; 4.6 `JWT_EXPIRES_IN=15m` y `REFRESH_EXPIRES_IN`;
  sección 3, puertos del módulo `auth`.

## 6. Queda a criterio del constructor

Nombres internos de archivos y puertos dentro de la convención; forma del `TokenService` y del
repositorio de sesiones; textos no listados en 5.9; si el guard de permisos y el de sesión son uno o
dos; cómo inyectar el reloj en el throttler.
