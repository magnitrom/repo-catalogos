# Plan 013 · Implementación del cierre de entrega de la API

> Ejecución inline, tarea por tarea, con TDD y commit al cerrar cada una. Rama
> `feature/cierre-entrega` (sale de `feature/listados-paginados`).

- **Fecha:** 2026-12-09
- **Proyecto:** API y README raíz
- **Diseño:** `planes/012-diseno-cierre-entrega.md` (aprobado). Ante conflicto manda el diseño.
- **Objetivo:** ninguna entrada del cliente provoca 500 por el carácter nulo; `details` sin
  repetidos; parámetro de listado vacío = ausente; búsqueda independiente del locale; README probado
  desde un clon limpio.
- **Stack:** el existente, sin dependencias nuevas.

## Restricciones globales

- Gobernanza 4.2: textos en `src/common/messages`, patrones en `src/common/constants` sin bandera
  `g`, importación por los `index.ts`.
- Los cuerpos no cambian de semántica: `upcDescription` vacía o de solo espacios sigue guardándose
  `null`; en PATCH, ausente sigue siendo «no cambia».
- El ensayo no toca el contenedor `prueba-upc-db` ni su volumen: otro nombre de proyecto de compose
  y otro puerto.

## Foco de revisión

1. Carácter nulo dentro de un objeto o lista anidada del cuerpo (por ejemplo `permissions` de un
   rol) → 400 con la ruta del campo, no 500 → e2e Tarea 1.
2. `q=%00` en productos y usuarios, y `%00` en `:username` de la ruta → 400, no 500 → e2e Tarea 1.
3. `page=&pageSize=&sort=&order=` → 200 con los valores por defecto; `page=%20` también → e2e
   Tarea 2.
4. `upcDescription: ""` en POST y `"   "` en PATCH siguen guardando `null` (la transformación de
   vacíos no alcanza a los cuerpos) → e2e existentes de productos.
5. `details` deduplicado sin perder dos mensajes distintos del mismo campo → unitaria Tarea 1.

---

## Tarea 1 · Entrada robusta: carácter nulo y `details` sin repetidos

**Archivos:** `src/common/http/create-validation-pipe.ts`, `src/common/messages/*`,
`src/common/constants/patterns.constants.ts`, pruebas unitarias del pipe y e2e de productos,
usuarios y roles.

- [ ] Unitaria RED: `toFieldErrors` (exportada para la prueba) con dos errores iguales devuelve uno;
      con dos mensajes distintos del mismo campo devuelve dos. Hallar el campo con `\u0000`: texto
      plano, objeto anidado (`a.b`), lista (`permissions.1`).
- [ ] e2e RED: `POST /products` con `upcDescription: "a\u0000b"` → 400 `details[0].field` =
      `upcDescription`; `GET /products?q=%00` → 400 en `q`; `GET /users?q=%00` → 400 en `q`;
      `POST /roles` con `permissions: ["products:read", "x\u0000"]` → 400 en `permissions.1`;
      `GET /users/a%00b` → 400; `GET /products?page=abc` → `details` con una sola entrada;
      `POST /products` con `upcCode` numérico → una sola entrada por mensaje en `upcCode`.
- [ ] Implementar: el pipe global extiende `ValidationPipe`; antes de validar, para `body`, `query`
      y `param`, busca la primera ruta con un texto que contenga `\u0000` (`Patterns.NullChar`) y
      lanza `ValidationFailedException` con
      `{ field: ruta, message: VALIDATION_MESSAGES.nullChar() }`. `toFieldErrors` quita los pares
      repetidos.
- [ ] Verde: `npm test`, `npm run test:e2e`, `npm run lint`, `npm run build`.
- [ ] Commit: `fix(api): rechazar el carácter nulo y no repetir errores en details`.

## Tarea 2 · Listados: vacío = ausente, búsqueda independiente del locale y orden interno

**Archivos:** `src/common/http/dto-transforms.ts`, `src/common/http/list-query.dto.ts`, DTO de
listado de productos y usuarios, `prisma-product.repository.ts`, `sql-like.ts`,
`common/domain/page.ts`, `users.test-doubles.ts`, e2e de productos y usuarios.

- [ ] e2e RED: `GET /products?page=&pageSize=&q=&sort=&order=&categoryCode=&subCategoryCode=` → 200
      igual a `GET /products`; `page=%20` → 200 página 1;
      `GET /users?page=&sort=&order=&role=&active=` → 200 con el mismo `total` que `GET /users`; e2e
      de usuarios `q=%5C` → `total` 0.
- [ ] Implementar: `ToInt` y `ToBoolean` devuelven `undefined` ante texto vacío o de solo espacios;
      `sort` y `order` llevan una transformación `BlankAsAbsent()`; códigos y `role` vacíos pasan a
      `undefined` en la transformación (se quita el `|| undefined` de los controladores). Búsqueda
      `lower(unaccent(…))` en ambos lados (sin RED posible en esta base: ruling).
- [ ] Orden interno: `escapeLike` sin expresión regular con `g` (prueba unitaria existente en
      verde); `page.ts` importa de `../enums`; el doble de usuarios devuelve
      `{ items, total, page, pageSize }`.
- [ ] Verde: `npm test`, `npm run test:e2e`, `npm run lint`, `npm run build`.
- [ ] Commit:
      `fix(api): parámetros de listado vacíos como ausentes y búsqueda independiente del locale`.

## Tarea 3 · Documentación y ensayo desde cero

- [ ] Contrato 1.3: 5.6 con «un parámetro vacío o de solo espacios se trata como ausente»; 4 con el
      carácter nulo. README de la API: el alta de ejemplo con un UPC fuera del prefijo `0999990`.
      README raíz: «Estado» con lo que está disponible. CHANGELOG: entradas de las Tareas 1 y 2 y la
      línea en blanco suelta de «Cambiado».
- [ ] Ensayo: `git clone` local de la rama en la carpeta temporal de la sesión; seguir el README
      raíz con `docker compose -p prueba-ensayo` y `POSTGRES_PORT` libre; migraciones, carga, API en
      un puerto libre, `curl` de `/health`, login y `/products`. Corregir lo que falle; al final
      `docker compose -p prueba-ensayo down -v` y borrar el clon.
- [ ] Commits: `docs(be): contrato y README al día para la entrega` (y `docs: …` para el README raíz
      si cambia) y `docs(ia): bitácora del cierre de entrega`.
