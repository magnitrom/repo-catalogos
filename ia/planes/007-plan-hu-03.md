# Plan 007 · Implementación de HU-03 (autenticación, sesiones y RBAC)

> Ejecución inline, tarea por tarea, con commit al cerrar cada una. Rama
> `feature/hu-03-autenticacion`.

- **Fecha:** 2026-12-09
- **Proyecto:** API
- **Diseño:** `planes/006-diseno-hu-03.md` (aprobado). Se leen juntos.
- **Objetivo:** login, refresh rotado con sesión absoluta, logout, `/auth/me`, cambio y
  restablecimiento de contraseña con cambio obligatorio, RBAC desde la base, administración de
  usuarios y roles, y el transversal de errores.
- **Stack nuevo:** `@nestjs/jwt` 11.0.2, `@nestjs/throttler` 6.8.0, `@nestjs/swagger` 11.4.8,
  `cookie-parser` 1.4.7 y `@types/cookie-parser` 1.4.10. Son las últimas de la línea de Nest 11 que
  se publican en CommonJS (las 12 de jwt y swagger son solo ESM, el mismo problema que
  `@nestjs/config`).

## Restricciones globales

- Gobernanza 4.2: sin literales sueltos. Enums nuevos en `src/common/enums`, parámetros en
  `src/common/constants`, textos en `src/common/messages`. `domain/` y `application/` sin NestJS,
  Prisma, JWT, bcrypt ni `crypto`.
- Access: JWT HS256, `JWT_EXPIRES_IN` (15m), claims `sub`, `sid`. Sin rol ni permisos en el token.
- Sesión absoluta: `REFRESH_EXPIRES_IN` (7d) desde el login; cada refresh hereda `expires_at`.
- Cookies `access_token` (Path `/`) y `refresh_token` (Path `/auth/refresh`): `HttpOnly`,
  `SameSite=Strict`, `Secure` = `COOKIE_SECURE`, `Max-Age` = lo que le queda a la sesión.
- Mensajes de 401 exactos: «Usuario o contraseña incorrectos», «Inicia sesión para continuar», «La
  sesión expiró. Inicia sesión de nuevo». Resto de textos: tabla 5.9 del diseño.
- Orden del guard: sesión válida → contraseña temporal → permiso.
- Las pruebas no modifican `admin@prueba.local` ni `manager@prueba.local`.

## Foco de revisión

1. Tiempo de respuesta del login con usuario inexistente igual al de contraseña mala: se compara
   contra un hash ficticio → prueba en Tarea 2.
2. Token firmado con otro secreto, con `alg: none` o basura → 401 «Inicia sesión para continuar» →
   e2e en Tarea 3.
3. Usuario borrado o con rol cambiado mientras su sesión vive → la petición siguiente refleja la
   base (401 o permisos nuevos) → e2e en Tarea 3.
4. Cookie de refresh enviada después del logout → 401 → prueba en Tarea 2.
5. Usuario con mayúsculas o espacios (` Admin@Prueba.local`) → se normaliza a minúsculas sin
   espacios en login y restablecimiento → prueba en Tarea 2.

## Archivos

| Archivo                                                           | Responsabilidad                                                                               |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `prisma/migrations/<ts>_users_must_change_password/`              | Columna `users.must_change_password`                                                          |
| `src/common/enums/{cookie-name,header-name,token-status}.enum.ts` | Nombres de cookies y headers; resultado de verificar un token                                 |
| `src/common/enums/{domain-error-code,route}.enum.ts`              | Códigos de error y rutas nuevas                                                               |
| `src/common/constants/auth.constants.ts`                          | `AuthSettings`: rutas de cookie, bytes, límites, temporales                                   |
| `src/common/messages/auth.messages.ts`                            | Textos de 5.9 y del 429                                                                       |
| `src/common/domain/duration.ts`                                   | `parseDuration('15m') → ms`                                                                   |
| `src/common/application/random-source.port.ts`                    | Puerto `RandomSource`                                                                         |
| `src/common/infrastructure/crypto-random-source.ts`               | Adaptador con `crypto.randomInt`                                                              |
| `src/common/http/*`                                               | Middleware `requestId`, filtro global, mapa código → estado, `ValidationPipe`                 |
| `src/auth/domain/*`                                               | `Actor`, `UserView`, errores, política y generador de temporales                              |
| `src/auth/application/*.port.ts`                                  | `UserRepository`, `SessionRepository`, `TokenService`                                         |
| `src/auth/application/*.use-case.ts`                              | `Login`, `RefreshSession`, `Logout`, `AuthenticateRequest`, `ChangePassword`, `ResetPassword` |
| `src/auth/infrastructure/*`                                       | Repositorios Prisma, `JwtTokenService`                                                        |
| `src/auth/interfaces/http/*`                                      | Controlador, DTO, guards, decoradores, cookies                                                |
| `src/auth/interfaces/cli/reset-password.main.ts`                  | `npm run user:reset-password -- <usuario>`                                                    |
| `src/auth/auth.module.ts`                                         | Enlaza puertos y adaptadores                                                                  |
| `src/users/{domain,application,infrastructure,interfaces/http}/*` | Administración de usuarios y roles                                                            |

## Tarea 1 · Transversal: formato de error, `requestId`, validación, CORS y OpenAPI

**Produce:** `RequestIdMiddleware` (lee `x-request-id` si es UUID, si no `crypto.randomUUID()`; lo
deja en `req.requestId` y en el header de respuesta); `GlobalExceptionFilter`;
`DOMAIN_ERROR_STATUS: Record<DomainErrorCode, number>`; `createValidationPipe()`;
`configureApp(app: INestApplication): void` en `src/common/http/configure-app.ts`, usado por
`main.ts` **y por los e2e** (así las pruebas ven lo mismo que producción).
`parseDuration(value: string): number` y `Patterns.Duration = /^(\d+)([smhd])$/`; `env.validation`
exige ese formato en `JWT_EXPIRES_IN` y `REFRESH_EXPIRES_IN`.

- [ ] Pruebas (rojo):
  - `duration.spec.ts`: `parseDuration('15m') === 900000`, `'7d' === 604800000`, `'8h'`, `'30s'`;
    `'15'` y `'1w'` lanzan error.
  - `test/app.e2e-spec.ts`: `GET /no-existe` → 404 con `{ statusCode, error, message, requestId }` y
    header `x-request-id` igual a `requestId`; un `x-request-id` UUID enviado se devuelve igual; uno
    no UUID se reemplaza; preflight `OPTIONS /health` con `Origin: http://localhost:3001` →
    `access-control-allow-origin` igual y `allow-credentials: true`; con `Origin: http://evil.local`
    → sin `access-control-allow-origin`.
  - `global-exception.filter.spec.ts`: un `Error` cualquiera → 500 «Ocurrió un error inesperado» sin
    `stack`; con `exposeDetails: true` incluye `stack`; un `DomainError` con `InvalidUpcCode` → 400
    con su mensaje.
- [ ] Implementar; `npm i -E @nestjs/swagger@11.4.8 cookie-parser@1.4.7` y
      `npm i -DE @types/cookie-parser@1.4.10`. OpenAPI en `Route.Docs` (`docs`).
- [ ] Verde: `npx jest`, `npm run test:e2e`, `npm run lint`.
- [ ] Commit: `feat(common): formato único de error, requestId, validación, CORS y OpenAPI (HU-03)`.

## Tarea 2 · Dominio y casos de uso de autenticación

**Consume:** `PasswordHasher`, `Clock`, `RandomSource`, enums `Role`, `Permission`.

**Produce:**

```ts
// auth/domain
interface UserView { id: number; username: string; role: string; permissions: Permission[]; mustChangePassword: boolean }
// role es string: Role queda como enum de roles del sistema; la Tarea 4 agrega roles personalizados
interface Actor extends UserView { sessionId: string }
interface UserRecord extends UserView { passwordHash: string }
normalizeUsername(raw: string): string                 // trim + toLowerCase
assertPasswordPolicy(candidate: string): void          // WeakPasswordError
generateTemporaryPassword(random: RandomSource): string // XXXX-XXXX-XXXX-XXXX
// auth/application
interface UserRepository {
  findByUsername(username: string): Promise<UserRecord | null>;
  findById(userId: number): Promise<UserRecord | null>;          // RefreshSession arma `user`
  updatePassword(userId: number, passwordHash: string, mustChangePassword: boolean): Promise<void>;
}
interface SessionRepository {
  create(userId: number, refreshTokenHash: string, expiresAt: Date): Promise<string>; // sessionId
  findRefreshToken(tokenHash: string): Promise<RefreshTokenRecord | null>;
  rotate(oldTokenId: number, newTokenHash: string, expiresAt: Date, now: Date): Promise<void>;
  revokeSession(sessionId: string, now: Date): Promise<void>;
  revokeUserSessions(userId: number, now: Date, exceptSessionId?: string): Promise<void>;
  findActor(sessionId: string, userId: number): Promise<{ actor: Actor; revoked: boolean } | null>;
}
interface RefreshTokenRecord { id: number; sessionId: string; userId: number; expiresAt: Date; revokedAt: Date | null; sessionRevokedAt: Date | null }
interface TokenService {
  signAccess(claims: { userId: number; sessionId: string }): Promise<string>;
  verifyAccess(token: string): Promise<{ status: TokenStatus; userId?: number; sessionId?: string }>;
  newRefreshToken(): { token: string; hash: string };
  hashRefreshToken(token: string): string;
}
interface IssuedSession { accessToken: string; refreshToken: string; expiresAt: Date; user: UserView }
class Login          { execute(input: { username: string; password: string }): Promise<IssuedSession> }
class RefreshSession { execute(refreshToken: string | undefined): Promise<IssuedSession> }
class Logout         { execute(accessToken: string | undefined): Promise<void> }
class AuthenticateRequest {
  execute(input: { token: string | undefined; permission?: Permission; allowPendingPasswordChange: boolean }): Promise<Actor>
}
class ChangePassword { execute(actor: Actor, input: { currentPassword: string; newPassword: string }): Promise<void> }
class ResetPassword  { execute(input: { username: string; requestedBy?: Actor }): Promise<{ username: string; temporaryPassword: string }> }
```

`TokenStatus`: `Valid`, `Expired`, `Invalid`. `verifyAccess` devuelve `sessionId` también si está
vencido (lo usa `Logout`). Los casos de uso reciben `sessionTtlMs` por constructor. Errores con su
`DomainErrorCode` (tabla 5.9). `Login` sin usuario compara contra `DUMMY_PASSWORD_HASH` (constante
bcrypt de una cadena aleatoria) antes de lanzar `InvalidCredentials`.

- [ ] Pruebas (rojo), con repositorios en memoria y reloj fijo `2026-12-09T12:00:00Z`:
  - `Login`: emite sesión con `expiresAt` = ahora + 7d y `user` sin `passwordHash`; usuario
    inexistente y contraseña mala lanzan el mismo `InvalidCredentialsError` y en ambos se llamó a
    `hasher.verify` una vez; `'  Admin@Prueba.local '` entra como `admin@prueba.local`.
  - `RefreshSession`: rota (el viejo queda revocado, el nuevo hereda `expiresAt`); reuso del viejo →
    `SessionExpiredError` y la sesión queda revocada; vencido → `SessionExpiredError`; `undefined` →
    `SessionExpiredError`; refresh de una sesión cerrada por logout → `SessionExpiredError`.
  - `Logout`: token vencido con firma válida revoca su sesión; `undefined` o inválido no falla.
  - `AuthenticateRequest`: sin token → `SessionRequired`; vencido → `SessionExpired`; inválido →
    `SessionRequired`; sesión revocada o usuario inexistente → `SessionRequired`; marca activa y
    ruta no permitida → `PasswordChangeRequired` aunque tenga el permiso; marca activa y ruta
    permitida → `Actor`; sin el permiso → `PermissionDenied`.
  - `ChangePassword`: actual mala → `InvalidCurrentPassword`; `'corta1'`, `'sinnumeros'`,
    `'12345678'` y 73 caracteres → `WeakPassword`; igual a la actual → `PasswordReused`; éxito apaga
    la marca y revoca las demás sesiones, no la actual.
  - `ResetPassword`: marca y revoca todas las sesiones; temporal cumple la política y el formato
    `^[A-HJ-NP-Za-km-z2-9]{4}(-[A-HJ-NP-Za-km-z2-9]{4}){3}$`; inexistente → `UserNotFound`;
    `requestedBy` es el mismo usuario → `SelfResetNotAllowed`; sin `requestedBy` (consola) sí
    permite a cualquiera.
- [ ] Migración `users_must_change_password_and_active` (`must_change_password` default false y
      `active` default true) y `npm run db:generate`. `UserRecord` suma `active: boolean`; `Login`,
      `RefreshSession` y `AuthenticateRequest` tratan a un inactivo como inexistente (pruebas: login
      de inactivo → `InvalidCredentials`; refresh → `SessionExpired`; petición → `SessionRequired`).
- [ ] Implementar dominio, puertos y casos de uso. Verde: `npx jest src/auth`, `npm run lint`.
- [ ] Commit: `feat(auth): casos de uso de login, sesiones y contraseñas (HU-03)`.

## Tarea 3 · Adaptadores, endpoints, guards y consola

**Consume:** Tarea 1 (`configureApp`, filtro) y Tarea 2 (puertos y casos de uso).

**Produce:** `PrismaUserRepository`, `PrismaSessionRepository` (cada método que escribe en una
transacción; `findActor` en una consulta con `include` de rol y permisos); `JwtTokenService`
(`@nestjs/jwt`, refresh con `randomBytes(AuthSettings.RefreshTokenBytes)` en base64url y SHA-256
hex); `SessionGuard` global vía `APP_GUARD` que llama a `AuthenticateRequest`; decoradores
`@Public()`, `@AllowPendingPasswordChange()`, `@RequirePermission(p)`, `@CurrentActor()`;
`AuthCookies.write(res, session, now)` y `AuthCookies.clear(res)`; `AuthController` con los seis
endpoints de 5.4; `ThrottlerModule` con `AuthSettings.LoginThrottle` (5 por 60 000 ms) aplicado solo
a login y refresh; `HealthController` con `@Public()`. Script
`"user:reset-password": "nest build && node dist/auth/interfaces/cli/reset-password.main.js"` (npm
agrega el usuario al final).

- [ ] Pruebas e2e (rojo) en `test/auth.e2e-spec.ts`. `beforeAll` crea `e2e-admin@prueba.local` y
      `e2e-manager@prueba.local` (`E2e-Admin1` y `E2e-Manager1`, roles del `db:load`) con Prisma;
      `afterAll` los borra con sus sesiones:
  - login → 200, body `{ accessToken, user }` con `mustChangePassword: false`, dos `Set-Cookie` con
    `HttpOnly`, `SameSite=Strict`, sus `Path` y `Max-Age=604800`.
  - usuario inexistente y contraseña mala → 401 mismo `message`; body sin `password` → 400 con
    `details`; campo extra → 400.
  - `GET /auth/me` sin nada → 401 «Inicia sesión para continuar»; con cookie → 200; con Bearer →
    200; con `X-Jwt-Secret: otro` → igual que sin él; token firmado con otro secreto o `abc` → 401.
  - refresh → cookies nuevas; repetir con la vieja → 401 y luego la nueva también → 401.
  - logout → 204 y cookies vacías; el access anterior → 401.
  - manager → `reset-password` de otro → 403 «No tienes permiso para esta acción».
  - admin resetea a `e2e-manager` → 200 con temporal; login con la temporal → 200 y
    `mustChangePassword: true`; `GET /auth/me` → 200; `POST /auth/users/x/reset-password` con esa
    sesión → 403 «Debes cambiar…»; `change-password` → 204; luego `me` refleja `false`.
  - admin resetea su propio usuario → 400; usuario inexistente → 404.
  - borrar `e2e-manager` en la base con su sesión viva → siguiente `me` → 401.
  - `test/auth-throttle.e2e-spec.ts`: seis logins fallidos seguidos → el sexto 429 con `requestId`.
- [ ] `npm i -E @nestjs/jwt@11.0.2 @nestjs/throttler@6.8.0`; implementar.
- [ ] CLI: `npm run user:reset-password -- e2e-manager@prueba.local` imprime la temporal;
      inexistente → mensaje y código 1 (verificación manual, no e2e).
- [ ] Verde: `npx jest`, `npm run test:e2e`, `npm run lint`, `npm run build`.
- [ ] Commit: `feat(auth): endpoints, guards, cookies y consola de restablecimiento (HU-03)`.

## Tarea 4 · Administración de usuarios y roles (módulo `users`)

**Consume:** Tarea 3 (guards, `@RequirePermission`, `@CurrentActor`), `generateTemporaryPassword`,
`normalizeUsername`, `PasswordHasher`, `SessionRepository.revokeUserSessions`.

**Produce:** `Permission` suma `UsersRead`, `UsersManage`, `RolesRead`, `RolesManage` (con
descripción en `PERMISSION_DESCRIPTIONS`; admin las recibe).
`Patterns.RoleCode = /^[a-z][a-z0-9-]{1,29}$/`. `ADMIN_ONLY_PERMISSIONS` en `rbac.constants`.
Puertos `RoleRepository` y `UserAdminRepository`. Casos de uso:

```ts
class ListPermissions {
  execute(): PermissionView[];
} // { code, description }
class ListRoles {
  execute(): Promise<RoleView[]>;
} // { code, name, permissions, system, userCount }
class GetRole {
  execute(code: string): Promise<RoleView>;
}
class CreateRole {
  execute(input: { code: string; name: string; permissions: string[] }): Promise<RoleView>;
}
class UpdateRole {
  execute(code: string, input: { name: string; permissions: string[] }): Promise<RoleView>;
}
class DeleteRole {
  execute(code: string): Promise<void>;
}
class ListUsers {
  execute(): Promise<ManagedUserView[]>;
} // { id, username, role, active, mustChangePassword, createdAt }
class GetUser {
  execute(username: string): Promise<ManagedUserView>;
}
class CreateUser {
  execute(input: {
    username: string;
    role: string;
  }): Promise<{ user: ManagedUserView; temporaryPassword: string }>;
}
class UpdateUser {
  execute(
    actor: Actor,
    username: string,
    input: { role?: string; active?: boolean },
  ): Promise<ManagedUserView>;
}
```

`system` = el código está en `Role`. La comprobación de «último admin activo» y el cambio que la
provoca van en la misma transacción del repositorio.

- [ ] Pruebas unitarias (rojo), repositorios en memoria:
  - `CreateRole`: código repetido → `RoleAlreadyExists`; permiso `products:fly` →
    `UnknownPermission`; lista vacía → `UnknownPermission` (el DTO ya lo frena con 400).
  - `CreateRole`/`UpdateRole` con `users:manage`, `roles:manage` o `users:reset-password` →
    `AdminOnlyPermission`; `CreateRole` con código `admin` o `manager` → `RoleAlreadyExists`.
  - `UpdateRole`/`DeleteRole` sobre `admin` o `manager` → `RoleProtected`; `DeleteRole` con usuarios
    → `RoleInUse`; inexistente → `RoleNotFound`.
  - `CreateUser`: normaliza el correo, rol inexistente → `RoleNotFound`, repetido →
    `UserAlreadyExists`, guarda el hash de la temporal con `mustChangePassword: true` y la devuelve.
  - `UpdateUser`: sobre uno mismo → `SelfModificationNotAllowed`; desactivar o cambiar de rol al
    único admin activo → `LastActiveAdmin`; desactivar revoca todas sus sesiones; reactivar no toca
    contraseña ni marca.
- [ ] Migración de datos `admin_management_permissions`: inserta los cuatro permisos nuevos y los
      asigna a `admin` si el rol existe (idempotente, `ON CONFLICT DO NOTHING`).
- [ ] Carga inicial: `PrismaLoadRepository` da a `admin` todos los permisos siempre y a los demás
      roles del sistema su matriz solo si la carga los crea. Verificación: quitar `catalog:read` a
      `manager` en la base, repetir `db:load` → sigue sin él; `admin` tiene los 10 permisos. Volver
      a dejar `manager` como estaba.
- [ ] Endpoints de 5.12 en `UsersController` y `RolesController`; DTO con `class-validator`
      (`IsEmail`, `Matches(Patterns.RoleCode)`, `ArrayNotEmpty`); OpenAPI.
- [ ] e2e `test/users.e2e-spec.ts` con `e2e-users-admin@prueba.local`, `e2e-lector@prueba.local` y
      el rol `e2e-lector` (`products:read`), todos borrados en `afterAll`: crear rol → 201; crear
      usuario con ese rol → 201 con temporal; entra con la temporal, cambia la contraseña y `me`
      muestra `permissions: ["products:read"]`; cambiar su rol a `manager` → su `me` siguiente
      incluye `catalog:read`; desactivar → su `me` → 401 y su login → 401 «Usuario o contraseña
      incorrectos»; eliminar `e2e-lector` con usuarios → 409; `manager` → 403 en `GET /users` y
      `POST /roles`; el admin del test se desactiva a sí mismo → 400.
- [ ] Verde: `npx jest`, `npm run test:e2e`, `npm run lint`, `npm run db:load` dos veces.
- [ ] Commit: `feat(users): administración de usuarios y roles (HU-03)`.

## Tarea 5 · Documentación

- [ ] ADR-018, ADR-019 (índice marca ADR-003 «Reemplazada por ADR-019»), ADR-020; espejo de 019 y
      020 en `fe-catalogos-productos/docs/adr/`.
- [ ] Contrato 1.1: endpoints de usuarios, roles y permisos (5.12) con sus esquemas; cookie de
      access «Dura lo que la sesión (hasta 7 días); el token vence a los 15 minutos», logout revoca
      la sesión y es público, `change-password`, `mustChangePassword`, 403 de contraseña temporal,
      429, 400 de uno mismo, header `x-request-id`.
- [ ] Gobernanza 3, 4.3 y 4.6; `CONTEXT.md` (Sesión, Refresh token, Contraseña temporal); README
      (credenciales, auth con curl, `user:reset-password`, OpenAPI); CHANGELOG (corrige «8 horas»).
- [ ] `ia/`: bitácora y decisiones nuevas, si las hubo durante la implementación.
- [ ] Commits: `docs(be): ADR-018 a 020, contrato 1.1 y README de autenticación (HU-03)` y
      `docs(ia): bitácora de la implementación de HU-03`.
