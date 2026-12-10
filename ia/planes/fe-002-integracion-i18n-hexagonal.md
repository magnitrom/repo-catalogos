# Plan FE-002 · Integración con la API, i18n, `common/` y hexagonal

- **Fecha:** 2026-12-09
- **Proyecto:** Front
- **Estado:** implementado y verificado contra la API de la rama de HU-03

## 1. Punto de partida

La maquetación (FE-001) consumía un único `lib/api` con datos de maquetación y textos escritos en
cada componente. La API ya publica autenticación con refresh rotado, contraseñas temporales,
usuarios y roles; todavía no publica catálogo ni productos. Hacían falta dos fuentes a la vez sin
que las pantallas lo noten.

## 2. Capas

| Capa                       | Contenido                                                     | Depende de             |
| -------------------------- | ------------------------------------------------------------- | ---------------------- |
| `core/<m>/domain`          | Modelos del contrato y reglas puras (`isSelf`, `canDeleteRole`, `filterProducts`, permisos exclusivos de admin) | `common`               |
| `core/<m>/application`     | Puerto `<M>Gateway` y `create<M>UseCases(gateway)`             | `domain`               |
| `core/<m>/infrastructure`  | `Http<M>Gateway` sobre `HttpClient`; `Mock<M>Gateway` en catálogo y productos | `application`, `shared` |
| `core/shared`              | `HttpClient` (único `fetch`, refresh único en vuelo, `ApiError`) | `common`               |
| `core/container.ts`        | Elige adaptadores por entorno y conecta la señal «sesión expiró» | todo `core`            |
| `lib/services`, `hooks`    | Entregan casos de uso a React                                  | `core`                 |
| `components`, `app`        | Interfaz; textos por `useTranslations`                         | `hooks`, `common`      |

Casos de uso como funciones que devuelven un objeto, no clases: menos ceremonia y el tipo sale de
`ReturnType`. La caché de categorías vive en el caso de uso, no en el hook, y se limpia al cerrar
sesión.

## 3. Sesión

- Un 401 dispara un solo `POST /auth/refresh` compartido por las peticiones en vuelo (el token rota
  en cada uso). Si falla, la señal `sessionExpired` marca la sesión como vencida solo si había una
  abierta: el 401 del primer `GET /auth/me` significa anónimo, no vencido.
- La API no da un código de error para «debe cambiar la contraseña»; el Front se guía por
  `user.mustChangePassword` de login y `/auth/me`. El marco lleva a `/change-password` y no pinta
  nada más.

## 4. Textos y literales

- next-intl sin rutas por idioma. `es.json` tipa las claves por `AppConfig`, así que una clave mal
  escrita falla en `tsc`. Plurales ICU para conteos.
- Código fuera de React (esquemas Zod, adaptadores de maquetación) usa `createTranslator`.
- Los mensajes de error de la API se muestran tal cual: ya vienen en español y con el detalle.

## 5. Riesgos y cómo se cubren

| Riesgo                                                     | Cobertura                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------- |
| Campo deshabilitado en react-hook-form llega `undefined`   | El código de rol en edición es `readOnly`, no `disabled`.           |
| Acciones sobre la propia cuenta (la API responde 400)      | La fila propia muestra «Tú» sin menú.                               |
| Permisos exclusivos de admin en un rol propio (400)        | Casillas deshabilitadas con el motivo.                              |
| Catálogo de la API aún inexistente                         | `NEXT_PUBLIC_CATALOG_SOURCE=mock` por defecto; mismo puerto.        |

## 6. Pendiente

- Pasar catálogo y productos a `api` cuando la API publique `/categories` y `/products`, y borrar
  los adaptadores de maquetación.
- Pruebas de `HttpClient` y de casos de uso con puertos falsos (HU-E1).
