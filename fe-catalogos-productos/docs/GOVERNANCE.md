# Gobernanza del frontend · fe-catalogos-productos

Todo cambio en este proyecto sigue esta gobernanza. Si una regla deja de servir, se cambia aquí y se
registra la decisión como ADR en `docs/adr/`; no se ignora.

Proyecto: Front del Catálogo de Productos UPC. Stack obligatorio y no negociable: Node.js 22 LTS,
npm, React con Next.js (App Router), TypeScript. Puerto 3001. Zona horaria UTC en todo intercambio
con la API; las fechas se muestran legibles. La API tiene su propia gobernanza en
[`be-catalogos-productos/docs/GOVERNANCE.md`](../../be-catalogos-productos/docs/GOVERNANCE.md);
desde aquí solo se enlaza para el contrato de la API (su sección 4.3 y `/docs`).

Tiempo limitado: lo obligatorio es HU-01 a HU-04. Ninguna regla de este documento puede costar más
tiempo del que ahorra. Criterio general: prevalecen las buenas prácticas; cada desvío del enunciado
se documenta en un ADR y se lista en «Diferencias con el enunciado» del README.

## Índice

1. [Objetivo y alcance](#1-objetivo-y-alcance)
2. [Principios](#2-principios)
3. [Estructura](#3-estructura)
4. [Convenciones](#4-convenciones)
5. [Calidad](#5-calidad)
6. [Rendimiento](#6-rendimiento)
7. [Observabilidad](#7-observabilidad)
8. [Seguridad](#8-seguridad)
9. [Dependencias](#9-dependencias)
10. [Decisiones](#10-decisiones)
11. [Ramas, commits y entrega](#11-ramas-commits-y-entrega)
12. [Uso de IA](#12-uso-de-ia)
13. [Documentación](#13-documentación)
14. [Referencias](#14-referencias)

## 1. Objetivo y alcance

| Dentro                                                       | Fuera                               |
| ------------------------------------------------------------ | ----------------------------------- |
| Login, logout y cambio de contraseña, obligatorio con una    | La API y su contrato (backend)      |
| contraseña temporal (HU-03)                                  |                                     |
| Catálogo navegable por categoría y subcategoría (HU-01)      | Borrado de usuarios (se desactivan) |
| Usuarios: alta con contraseña temporal, cambio de rol,       |                                     |
| desactivar y reactivar, restablecer contraseña (HU-03)       |                                     |
| Roles propios con sus permisos (RBAC en base, ADR-018 API)   |                                     |
| Listado de productos con las columnas del PDF (HU-02, HU-04) | CRUD de categorías y subcategorías  |
| Detalle de producto (HU-02, HU-04)                           |                                     |
| Formulario de crear y editar con validación (HU-02)          |                                     |
| Eliminación con confirmación (HU-02)                         |                                     |
| Vista del manager sin opciones de escritura (HU-04)          |                                     |
| Selección dependiente Categoría → SubCategoría (HU-E3)       |                                     |

## 2. Principios

| Principio                     | Qué significa aquí                                                        |
| ----------------------------- | ------------------------------------------------------------------------- |
| Contrato primero              | Las pantallas se construyen sobre el contrato publicado por la API.       |
| Reglas de negocio en servidor | El Front valida para la experiencia; la API decide. Un 400 o 409 de la    |
|                               | API siempre se muestra, aunque el formulario lo hubiera dejado pasar.     |
| Seguro por defecto            | Lo que no está decidido se hace de la forma segura (sección 8).           |
| Reproducible                  | `npm install`, `cp .env.example .env`, `npm run dev`. Nada más.           |
| KISS                          | La pantalla más simple que cumple la HU.                                  |
| DRY con regla de tres         | Se extrae un componente a la tercera repetición.                          |
| Entrega incremental           | Cada commit deja `main` funcional y cita su HU.                           |
| Documentación al día          | Código y documentación cambian en el mismo commit.                        |
| Explicable                    | Todo se puede explicar y modificar en vivo en la defensa.                 |
| Contrato espejo               | Modelos de `core/<módulo>/domain`, copiados del contrato de la API.       |
|                               | El Front no inventa campos.                                               |
| La API decide                 | Los roles en el Front solo muestran u ocultan controles.                  |
| Estados explícitos            | Cada pantalla maneja cargando, vacío, error y éxito.                      |
| Accesible lo básico           | Etiquetas, foco visible, contraste, navegable con teclado.                |
| Responsive                    | Usable en 375 px y en escritorio.                                         |
| Adaptador por librería        | Toda librería externa (salvo React, Next, next-intl y Tailwind) entra por |
|                               | un módulo propio en `lib/`; los componentes no importan la librería.      |
| Textos centralizados          | Ningún texto de pantalla en el código: todo sale de                       |
|                               | `common/i18n/messages/es.json` (D-14).                                    |
| Sin literales sueltos         | Rutas, permisos, límites, patrones y claves viven en `common/` (D-15).    |

Consumo de servicios con arquitectura hexagonal (D-13): la interfaz habla con casos de uso; los
casos de uso, con puertos; los adaptadores HTTP o de maquetación implementan esos puertos.

## 3. Estructura

Diseño atómico (D-08): cada nivel solo usa los anteriores. Línea gráfica y pantallas aprobadas en
[`docs/design/mockups.html`](design/mockups.html).

| Carpeta                    | Responsabilidad                                                | No va aquí                  |
| -------------------------- | -------------------------------------------------------------- | --------------------------- |
| `app/(auth)/`              | Rutas `login` y `change-password`, layout sin navegación.      | `fetch`; lógica de negocio. |
| `app/(app)/`               | Rutas con sesión: `catalog`, `products`, `products/new`,       | `fetch`; lógica de negocio. |
|                            | `products/[id]`, `products/[id]/edit`, `users`, `roles`.       |                             |
|                            | Layout con barra lateral y encabezado que comprueba la sesión  |                             |
|                            | y lleva al cambio de contraseña si es temporal.                |                             |
| `components/ui/atoms/`     | Piezas mínimas: botón, campo, selector, chip de pasillo, rol,  | Composición; dominio; API.  |
|                            | código UPC, icono.                                             |                             |
| `components/ui/molecules/` | Átomos combinados: campo con etiqueta y error, aviso, código   | Dominio; API.               |
|                            | de barras, estado vacío.                                       |                             |
| `components/ui/organisms/` | Barra lateral, encabezado con buscador y menú de usuario,      | `fetch`; reglas de negocio. |
|                            | diálogos, menú de acciones, marco de la aplicación.            |                             |
| `components/<dominio>/`    | Organismos de `auth`, `catalog`, `products`, `users` y         | `fetch`; almacenamiento.    |
|                            | `roles`: ingreso, cambio de contraseña, columnas del           |                             |
|                            | catálogo, tabla, detalle, formulario, etiqueta, usuarios,      |                             |
|                            | roles y sus diálogos.                                          |                             |
| `core/<módulo>/domain/`    | Modelos y reglas puras de `auth`, `users`, `roles`,            | `fetch`; React.             |
|                            | `catalog` y `products`.                                        |                             |
| `core/<módulo>/`           | Puerto (`<módulo>.gateway.ts`) y casos de uso                  | `fetch`; React.             |
| `application/`             | (`create<Módulo>UseCases`). La interfaz solo usa estos.        |                             |
| `core/<módulo>/`           | Adaptadores: HTTP sobre `HttpClient` y, para catálogo y        | Componentes; estado de UI.  |
| `infrastructure/`          | productos, maquetación (D-10).                                 |                             |
| `core/shared/`             | `HttpClient` (único `fetch`: `credentials: 'include'`,         | Componentes.                |
|                            | refresh único en vuelo ante 401) y `ApiError`.                 |                             |
| `core/container.ts`        | Raíz de composición: elige adaptadores según el entorno.       | Lógica de negocio.          |
| `common/enums/`            | Permisos, roles del sistema, métodos y estados HTTP,           | Lógica.                     |
|                            | parámetros de URL.                                             |                             |
| `common/constants/`        | Rutas de la app y de la API, límites, patrones, entorno,       | Lógica.                     |
|                            | claves de almacenamiento, tiempos, geometría del código.       |                             |
| `common/utils/`            | Fechas UTC, UPC 1-5-5-1, texto sin acentos, clases, señales.   | JSX.                        |
| `common/i18n/`             | Mensajes (`messages/es.json`), configuración de next-intl,     | Textos en componentes.      |
|                            | traductor para código fuera de React y metadatos.              |                             |
| `lib/services/`            | `ServicesProvider` y `useServices()`: casos de uso para React. | Lógica de negocio.          |
| `lib/session/`             | Sesión en memoria a partir de `POST /auth/login` y             | Tokens; almacenamiento.     |
|                            | `GET /auth/me` (D-09).                                         |                             |
| `lib/preferences/`         | Preferencias de interfaz (barra contraída). Ningún otro        | Datos de sesión.            |
|                            | archivo toca `localStorage` (D-11).                            |                             |
| `lib/validation/`          | Esquemas de los formularios; mensajes desde i18n.              | Modelos del contrato.       |
| `hooks/`                   | `useProducts`, `useCatalog`, `useUsers`, `useRoles`,           | JSX.                        |
|                            | `useDescribeError`, `useAsync`, `useSidebarCollapsed`.         |                             |

Receta para una pantalla o un campo nuevo: contrato → modelo en `domain` → puerto y caso de uso →
adaptador → textos en `es.json` → esquema del formulario → componente → pantalla → README y
CHANGELOG.

## 4. Convenciones

### 4.1 Nombres

| Elemento             | Convención                            | Ejemplo                |
| -------------------- | ------------------------------------- | ---------------------- |
| Componentes          | `PascalCase.tsx`                      | `ProductTable.tsx`     |
| Hooks                | `useCamelCase.ts`                     | `useProducts.ts`       |
| Módulos de `lib/`,   | kebab-case                            | `http-client.ts`       |
| `core/` y `common/`  |                                       |                        |
| Esquemas             | `<entidad>.schema.ts`                 | `product.schema.ts`    |
| Carpetas de rutas    | kebab-case                            | `products/[id]/edit`   |
| Constantes y entorno | UPPER_SNAKE_CASE                      | `NEXT_PUBLIC_API_URL`  |
| Pruebas              | `<archivo>.test.tsx` junto al archivo | `ProductForm.test.tsx` |

### 4.2 Código

- TypeScript estricto: `strict` y `noUncheckedIndexedAccess`; sin `any` explícito.
- `import type` para tipos. ESLint y Prettier: comillas simples, punto y coma, 100 columnas.
- TSDoc en `lib/` (fronteras públicas). Comentarios que explican el porqué.
- Sin `console.log` ni código comentado en commits.
- Idioma: identificadores en inglés; textos de pantalla, documentación y commits en español
  (decisión D-02).

### 4.3 Server y Client Components

La autenticación va en una cookie httpOnly (ADR-004) y la sesión se reconstruye con `GET /auth/me`
al cargar; rol y permisos viven en memoria (D-09). El marco de `(app)`, las pantallas con datos y
`login` son Client Components; `app/layout.tsx` y las páginas que solo componen son Server
Components. `"use client"` solo donde hace falta: en la pantalla o el organismo interactivo, no en
cada átomo.

### 4.4 Estilos, formularios, fechas y entorno

- Estilos: Tailwind CSS 4 sobre los tokens de la línea gráfica, declarados en `@theme` de
  `app/globals.css` (colores, radios, tipografía). Sin colores ni medidas sueltas fuera de los
  tokens. Archivo se sirve con `next/font`, sin pedirla a terceros en cada visita. Decisión D-07.
- Foco del teclado: anillo de un solo color separado del control (`focus-visible`); tinta sobre
  fondos claros y amarillo sobre la barra lateral.
- Formularios: `react-hook-form` con resolver Zod. Errores debajo de cada campo; botón deshabilitado
  mientras guarda. La auditoría se muestra de solo lectura y no se envía (ADR-022).
- Fechas: se muestran en formato legible (`dd/mm/yyyy HH:mm UTC`) y se envían en UTC ISO 8601
  `YYYY-MM-DDTHH:mm:ssZ`. Campos JSON en camelCase, como el contrato.
- Variables de entorno: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_CATALOG_SOURCE` (`api` o `mock`) y
  `PORT`, leídas solo en `common/constants/env.constants.ts`. No existe ninguna variable con el
  secreto JWT (ADR-002). `.env` no se versiona (ADR-011).
- Textos: cada texto de pantalla es una clave de `common/i18n/messages/es.json`, con plurales ICU.
  Componentes con `useTranslations`, páginas con `generateMetadata` y esquemas o adaptadores con
  `translate` (D-14).

### 4.5 Scripts de npm

| Script   | Hace                                   |
| -------- | -------------------------------------- |
| `dev`    | Next en modo desarrollo, puerto 3001   |
| `build`  | Compila para producción                |
| `start`  | Sirve la compilación en el puerto 3001 |
| `lint`   | ESLint sin warnings                    |
| `format` | Prettier                               |
| `test`   | Jest con Testing Library               |

## 5. Calidad

### Definition of Done por HU

- Criterios de aceptación cumplidos y probados a mano con los dos roles, con las diferencias de los
  ADR aplicadas.
- Validación en el formulario y mensajes de error de la API visibles (incluido el 409 bajo
  `upcCode`).
- Estados de carga, vacío y error en cada pantalla tocada.
- Vista del manager sin controles de escritura.
- Lint y pruebas en verde. README y CHANGELOG al día. Commit que cita la HU.

### Checklist previa al commit

- Funciona en 375 px y en escritorio.
- Sin `fetch` fuera de `core/shared/infrastructure/http-client.ts`. Sin acceso al almacenamiento
  fuera de `lib/preferences`. Sin textos de pantalla ni rutas escritas a mano en componentes.
- Sin `console.log`. Lint y pruebas en verde.

### Pruebas (HU-E1)

| Qué se prueba                                                            | Cómo                      |
| ------------------------------------------------------------------------ | ------------------------- |
| `HttpClient`: `credentials`, errores traducidos, refresh y salida en 401 | Jest con `fetch` simulado |
| Casos de uso con un puerto falso                                         | Jest                      |
| Sesión: se reconstruye con `/auth/me`; nunca se guarda un token          | Jest con `fetch` simulado |
| Formulario: obligatorios, 12 dígitos, 409 bajo `upcCode`                 | Testing Library           |
| Visibilidad por rol                                                      | Testing Library           |

e2e con Playwright solo si alcanza el tiempo.

## 6. Rendimiento

- El listado se pide una vez por pantalla y se refresca tras crear, editar o eliminar. No se usa
  para verificar UPC duplicados: eso lo responde la API con 409 (ADR-015).
- Las categorías se cachean en memoria durante la sesión.
- Las subcategorías se piden al cambiar la categoría (HU-E3) y se cachean por categoría.

## 7. Observabilidad

- Sin `console.log` de depuración.
- Todo error de la API se muestra al usuario con un mensaje claro; ninguno se descarta en silencio.
  Un 401 por sesión vencida lleva al login con el aviso (ADR-003).
- Nunca tokens ni contraseñas en la consola.

## 8. Seguridad

### Reglas por defecto

- El Front nunca ve el token: viaja en una cookie httpOnly que envía el navegador. Nada de
  autenticación en el navegador: rol y permisos se leen de `GET /auth/me` y viven en memoria.
- Secretos nunca en `NEXT_PUBLIC_`. Sin credenciales en la URL. Sin `dangerouslySetInnerHTML`.
- Escrituras nunca por enlace GET: toda acción de escritura pasa por confirmación y por un caso de
  uso de `core`.
- Con `mustChangePassword` la API solo atiende el cambio de contraseña: el Front lleva a esa
  pantalla y no muestra el resto. Nadie administra su propia cuenta desde Usuarios.
- Cerrar sesión llama a `POST /auth/logout` y borra el estado en memoria.

### Áreas sensibles

Un cambio en `lib/session/`, `core/shared/infrastructure/`, `core/auth/` o en el manejo de roles
exige revisar esta sección y citar el ADR en el commit.

### Conflictos con el enunciado: decisiones

Decididas el 2026-12-09 por la persona responsable: en todos los puntos prevalece la práctica
segura. Los que afectan al Front tienen su ADR en [`docs/adr/`](adr/README.md) y se listan en
«Diferencias con el enunciado» del README. Los demás (6 a 9, 12, 13 y 16) son solo de la API.
Análisis previo en
[`ia/planes/003-conflictos-enunciado.md`](../../ia/planes/003-conflictos-enunciado.md).

| #   | Requisito del PDF                         | Decisión en el Front                                    | ADR |
| --- | ----------------------------------------- | ------------------------------------------------------- | --- |
| 1   | Login por GET con credenciales en la URL  | `POST /auth/login` con body JSON desde `core/auth`      | 001 |
| 2   | `NEXT_PUBLIC_JWT_SECRET` y `X-Jwt-Secret` | No existen; la API no los necesita                      | 002 |
| 3   | Token sin expiración                      | Al 401 por vencimiento, vuelta al login con mensaje     | 003 |
| 4   | Token en `localStorage`                   | Cookie httpOnly; rol y permisos en memoria (`/auth/me`) | 004 |
| 5   | Token en el body en escrituras            | Nunca; el navegador envía la cookie                     | 005 |
| 10  | Eliminar con GET desde un enlace          | Botón → confirmación → `DELETE` por `core/products`     | 010 |
| 11  | `.env` commiteado                         | Solo `.env.example`; `cp .env.example .env`             | 011 |
| 14  | Auditoría enviada por el Front            | Solo lectura en pantalla; no se envía                   | 022 |
| 15  | Unicidad verificada con el listado        | Se muestra el 409 de la API bajo `upcCode`              | 015 |

## 9. Dependencias

- Toda dependencia nueva se justifica en el commit: para qué, alternativa descartada, licencia.
- Una sola librería por necesidad. Versiones exactas (sin `^` ni `~`) y `package-lock.json`
  commiteado. `npm audit` antes de la entrega; cada override justificado. Sin saltos de versión
  mayor durante la prueba.
- Toda librería entra por el patrón adaptador: un módulo propio en `lib/` que la envuelve.
  Excepciones: Tailwind no se importa desde el código (son clases sobre los tokens de
  `globals.css`) y next-intl se configura en `common/i18n/` y se usa con sus hooks.

| Necesidad           | Librería                                     | Dónde se encapsula                       |
| ------------------- | -------------------------------------------- | ---------------------------------------- |
| Estilos             | `tailwindcss`, `@tailwindcss/turbopack`      | `app/globals.css`                        |
| Formularios         | `react-hook-form`, `@hookform/resolvers`     | `components/products`, `components/auth` |
| Validación          | `zod`                                        | `lib/validation`                         |
| Textos (i18n)       | `next-intl`                                  | `common/i18n`                            |
| Estado del servidor | Ninguna: casos de uso de `core` y hooks      | `hooks/`                                 |
| Pruebas             | `jest`, `@testing-library/react`, `jest-dom` | —                                        |

## 10. Decisiones

- Desvío del enunciado o decisión con impacto en seguridad o datos: ADR en `docs/adr/` (enunciado,
  decisión, por qué, consecuencias, cómo se comprueba) y fila en «Diferencias con el enunciado» del
  README. Un ADR no se edita; se agrega otro que lo reemplaza.
- Decisión técnica de alcance local: fila en esta tabla con su motivo.

| ID   | Decisión                                                                               |
| ---- | -------------------------------------------------------------------------------------- |
| D-01 | Sin hexagonal: cinco pantallas y un contrato. Reemplazada por D-13.                    |
| D-02 | Identificadores en inglés; textos, documentación y commits en español.                 |
| D-03 | Pantallas autenticadas y login como Client Components. Lo que guarda el navegador lo   |
|      | reemplaza D-09.                                                                        |
| D-04 | CSS Modules sin librería. Reemplazada por D-07.                                        |
| D-05 | `react-hook-form` + Zod: validación por campo con poco código; descartados             |
|      | formularios controlados a mano por el volumen de campos.                               |
| D-06 | Sin librería de estado del servidor: hooks propios con caché en memoria bastan.        |
| D-07 | Tailwind CSS 4 sobre los tokens de la línea gráfica en lugar de CSS Modules: no se     |
|      | escribe CSS desde cero para siete pantallas con sus estados. Descartado shadcn/ui:     |
|      | traería su propio estilo y dependencias que la línea gráfica no necesita.              |
| D-08 | Diseño atómico en `components/ui/{atoms,molecules,organisms}` más organismos por       |
|      | dominio; grupos de rutas `(auth)` y `(app)` para separar layouts sin cambiar URLs.     |
| D-09 | Sesión en memoria desde `GET /auth/me`: el contrato la reconstruye al recargar, así    |
|      | que el navegador no guarda rol ni nombre.                                              |
| D-10 | Autenticación, usuarios y roles van contra la API real. Catálogo y productos usan un   |
|      | adaptador de maquetación con la misma firma y los mismos errores del contrato hasta    |
|      | que la API publique `/categories` y `/products`; pasar a la real es                    |
|      | `NEXT_PUBLIC_CATALOG_SOURCE=api`, sin tocar la interfaz.                               |
| D-11 | Barra lateral contraíble; la preferencia se guarda en `localStorage` por               |
|      | `lib/preferences`. Es interfaz, no sesión.                                             |
| D-12 | El buscador del encabezado filtra en el navegador el listado ya cargado. Reemplazada   |
|      | por D-16.                                                                              |
| D-13 | Consumo de servicios con arquitectura hexagonal por módulo (`core/<módulo>`: domain,   |
|      | application, infrastructure). Con usuarios, roles y la mezcla de API real y            |
|      | maquetación, cambiar de adaptador no debe tocar pantallas. Reemplaza a D-01.           |
| D-14 | Textos en `next-intl` sin rutas por idioma: un solo `es.json` con claves tipadas y     |
|      | plurales ICU. Agregar un idioma es sumar un archivo. Descartado un diccionario propio: |
|      | no da plurales ni comprobación de claves en `tsc`.                                     |
| D-15 | Carpeta `common/` para enums, constantes y utilidades compartidas: ninguna ruta,       |
|      | permiso, límite o patrón se escribe dos veces.                                         |
| D-16 | Las tablas buscan, ordenan y paginan por el puerto: `TableQuery` hacia el adaptador y  |
|      | `Page` (`{ items, total, page, pageSize }`, la respuesta acordada con la API) de       |
|      | vuelta. El estado vive en la URL (`?q&sort&order&page&size`). El adaptador HTTP acepta |
|      | también la lista entera y pagina en memoria hasta que la API publique SOL-001          |
|      | (`docs/solicitudes/`). Reemplaza a D-12.                                               |

## 11. Ramas, commits y entrega

- `main` siempre funcional. Ramas cortas `feature/<hu>-<tema>` (`feature/hu-03-login`).
- Sin force push sobre `main`. Nunca un único commit con todo.
- Conventional Commits con alcance: `feat(front): …`, `fix(front): …`, `test: …`, `docs: …`,
  `chore: …`. Cada commit deja el proyecto compilando y cita la HU cuando aplica:
  `feat(front): pantalla de login con sesión persistente (HU-03)`.
- Un `feat` o `fix` actualiza `CHANGELOG.md` en el mismo commit.
- Nunca credenciales reales. Las de prueba son las del PDF.
- Push con margen antes de las 10:00 p. m. (hora de El Salvador). Etiqueta `v1.0.0` en el commit
  entregado; `[Unreleased]` pasa a `[1.0.0]` con la fecha.

## 12. Uso de IA

- Carpeta `ia/` obligatoria en la raíz del repositorio: `README.md` (herramientas y cómo se usaron),
  `prompts/` (incluido el prompt de esta gobernanza), `planes/` (el plan de arquitectura de este
  proyecto se guarda antes de codificar) y `decisiones.md`.
- Por cada aporte de la IA: qué se aceptó, se modificó o se descartó, y por qué.
- `AGENTS.md` en este proyecto con las reglas esenciales y el enlace a esta gobernanza.

## 13. Documentación

Regla: la gobernanza define la regla, el ADR justifica el desvío, el README lo explica, el CHANGELOG
cuenta qué cambió y `CONTEXT.md` (raíz) fija el vocabulario. Un dato no se escribe en dos lugares;
se enlaza.

| Archivo              | Contenido                                                                 |
| -------------------- | ------------------------------------------------------------------------- |
| `README.md`          | Requisitos; cómo levantarlo; variables; cómo apuntar a la API; pantallas  |
|                      | y qué ve cada rol; credenciales de prueba; comandos de prueba y lint;     |
|                      | «Arquitectura» (estructura de carpetas y recorrido de guardar un          |
|                      | producto: pantalla → formulario → cliente de la API → respuesta →         |
|                      | mensaje); «Cómo agregar una pantalla o un campo»; «Diferencias con el     |
|                      | enunciado» (enunciado, implementado, ADR, cómo se comprueba); «Supuestos  |
|                      | y decisiones».                                                            |
| `CHANGELOG.md`       | Keep a Changelog, SemVer; `[Unreleased]` con Agregado, Cambiado,          |
|                      | Corregido y Seguridad; una línea por entrada, en lenguaje de usuario, con |
|                      | la HU entre paréntesis.                                                   |
| `docs/GOVERNANCE.md` | Este documento.                                                           |
| `docs/adr/`          | Un ADR por desvío del enunciado que toca al Front, con índice.            |
| `AGENTS.md`          | Stack, estructura, convenciones, comandos, qué no tocar, enlace aquí.     |

## 14. Referencias

- Enunciado: `paquete_candidato/PruebaTecnica_Productos_UPC.pdf`.
- Contrato de la API: `/docs` de la API en ejecución y la sección 4.3 de su gobernanza.
- [Next.js](https://nextjs.org/docs) · [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) ·
  [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) ·
  [ADR](https://adr.github.io/)
