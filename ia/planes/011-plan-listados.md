# Plan 011 · Implementación de búsqueda, paginado y orden en los listados

> Ejecución inline, tarea por tarea, con TDD y commit al cerrar cada una. Rama
> `feature/listados-paginados` (sale de `feature/hu-02-productos`).

- **Fecha:** 2026-12-09
- **Proyecto:** API
- **Diseño:** `planes/010-diseno-listados.md` (aprobado). Se leen juntos; ante conflicto manda el
  diseño.
- **Objetivo:** `GET /products` y `GET /users` con búsqueda, filtros, orden y paginado en un sobre
  `{ items, total, page, pageSize }`; `productCount` en el catálogo; contrato 1.3.
- **Stack:** el existente. Sin dependencias nuevas; extensión `unaccent` de PostgreSQL por
  migración.

## Restricciones globales

- Gobernanza 4.2: sin literales sueltos (enums, constantes y textos en `src/common`). `domain/` y
  `application/` sin NestJS, Prisma ni HTTP.
- `page` 1 por defecto, entero ≥ 1 y ≤ 2147483647; `pageSize` 20 por defecto, de 1 a 100; `q` hasta
  100 caracteres tras quitar espacios, vacío = sin búsqueda; `order` `asc` (defecto) o `desc`;
  `sort` `id` por defecto. Enteros: solo dígitos (`1e3`, `1.5`, `-1` → 400).
- Desempate por `id` en el sentido de `order`. `null` al final en `asc`, al principio en `desc`.
- Texto de productos ordenado con `COLLATE "es-x-icu"`. Búsqueda de productos sin mayúsculas ni
  tildes (`unaccent(lower(…))`); `%`, `_` y `\` literales.
- Ningún valor del cliente se interpola en SQL: parámetros enlazados (`Prisma.sql`) y columna de
  orden desde una tabla fija.
- Parámetro inválido o desconocido → 400 con `details` en ese parámetro. Página fuera de rango → 200
  con `items: []` y el `total` real.

## Foco de revisión

1. Parámetro repetido (`?page=1&page=2`, `?q=a&q=b`) llega como arreglo → 400 con `details`, no 500
   → e2e Tarea 1.
2. `q=%`, `q=_` y `q=\` → buscan el carácter literal, no todo; también en usuarios (Prisma
   `contains`) → e2e Tareas 1 y 2.
3. Página más allá de la última → `items: []` con el `total` real (el total no puede salir de la
   misma consulta paginada) → e2e Tarea 1.
4. Orden estable: con `pageSize=7`, las páginas 1 a 3 por `sort=updatedDate&order=desc` no repiten
   ni pierden ids respecto de la misma consulta con `pageSize=21` → e2e Tarea 1.
5. `q` de solo espacios → sin filtro; `q=AZÚCAR` encuentra «Azúcar»; `q` de 101 caracteres → 400 →
   unitaria y e2e Tarea 1.

---

## Tarea 1 · Piezas comunes y listado de productos

**Archivos:** `src/common/{enums,constants}/*`, `src/common/domain/page.ts` (+ spec),
`src/common/infrastructure/sql-like.ts` (+ spec), `src/common/http/list-query.dto.ts`,
`src/products/domain/product-search.ts` (+ spec), `src/products/application/*`,
`src/products/infrastructure/prisma-product.repository.ts`,
`src/products/interfaces/http/{dto/products.dto.ts,products.controller.ts}`, migración
`<timestamp>_unaccent_extension`, `test/products.e2e-spec.ts`.

**Produce:**

- Enums: `SortOrder { Asc = 'asc', Desc = 'desc' }`;
  `ProductSortField { Id='id', UpcCode='upcCode', UpcDescription='upcDescription', CategoryCode='categoryCode', SubCategoryCode='subCategoryCode', DateAdded='dateAdded', UpdatedDate='updatedDate', AddedBy='addedBy', ModifiedBy='modifiedBy' }`;
  `UserSortField { Id='id', Username='username', Role='role', Active='active', CreatedAt='createdAt' }`;
  `ListQueryParam { Page='page', PageSize='pageSize', Q='q', Sort='sort', Order='order', CategoryCode='categoryCode', SubCategoryCode='subCategoryCode', Role='role', Active='active' }`.
- `PageDefaults = { Page: 1, PageSize: 20, PageSizeMax: 100, PageMax: 2_147_483_647, SearchMax: 100 }`.
- `common/domain/page.ts`: `Page<T> { items: T[]; total: number; page: number; pageSize: number }`,
  `PageRequest<F extends string> { page: number; pageSize: number; sort: F; order: SortOrder }`,
  `offsetOf(r: Pick<PageRequest<string>, 'page' | 'pageSize'>): number` (`(page-1)*pageSize`).
- `common/infrastructure/sql-like.ts`: `escapeLike(text: string): string` (antepone `\` a `\`, `%` y
  `_`).
- `products/domain/product-search.ts`: `ProductSearch { text: string; upcDigits: string | null }` y
  `parseProductSearch(q?: string): ProductSearch | null` — trim; vacío → `null`; `upcDigits` = `q`
  sin espacios si son solo dígitos, si no `null`.
- `products/application`:
  `ProductListQuery { search: ProductSearch | null; categoryCode?: string; subCategoryCode?: string; page: PageRequest<ProductSortField> }`;
  `ProductRepository.list(query: ProductListQuery): Promise<Page<ProductRecord>>` sustituye a
  `list()`;
  `ListProducts.execute(input: Omit<ProductListQuery, 'search'> & { q?: string }): Promise<Page<ProductRecord>>`
  (aplica `parseProductSearch`).
- HTTP: `ListQueryDto` (base con `page`, `pageSize`, `q`, `order`; `sort` lo declara cada subclase
  con su enum) y `toPageRequest<F>(dto, defaultSort: F): PageRequest<F>` en
  `common/http/list-query.dto.ts`; `ProductListQueryDto` (suma `sort`, `categoryCode`,
  `subCategoryCode` con trim y mayúsculas); `ProductPageResponse` para OpenAPI.

**Pasos:**

- [ ] Pruebas en rojo:
  - `page.spec.ts`: `offsetOf({ page: 3, pageSize: 20 })` → 40.
  - `sql-like.spec.ts`: `escapeLike('50%_a\\b')` → `'50\\%\\_a\\\\b'`.
  - `product-search.spec.ts`: `undefined`, `''` y `'   '` → `null`; `' Azúcar '` →
    `{ text: 'Azúcar', upcDigits: null }`; `' 0104 3321 '` →
    `{ text: '0104 3321', upcDigits: '01043321' }`.
  - `products.use-cases.spec.ts`: `ListProducts` pasa al repositorio la búsqueda parseada, los
    filtros y la página tal cual (doble que registra la consulta).
  - e2e (`products.e2e-spec.ts`, describe «Listado»):
    - sin parámetros → `{ page: 1, pageSize: 20, total ≥ 111 }`, 20 ítems ordenados por `id`.
    - `pageSize=5&page=2` → los ítems 6 a 10 de `pageSize=10&page=1`.
    - `q=azucar` y `q=AZÚCAR` → todos contienen «azúcar» sin tildes ni mayúsculas, al menos uno;
      `q=0104` → incluye el UPC `010433218194`; `q=%25`, `q=_` y `q=%5C` → `total` 0; `q=%20%20` →
      mismo `total` que sin `q`.
    - `categoryCode=%20beb%20` → todos `BEB`; `subCategoryCode=BEB-AGU` → todos `BEB-AGU`;
      `categoryCode=ZZZ` → `total` 0.
    - `sort=updatedDate&order=desc` → `updatedDate` no crece; `sort=upcDescription` → orden igual a
      `localeCompare(…, 'es')` y los `null` al final; con `order=desc`, al principio.
    - Foco 4: páginas 1 a 3 con `pageSize=7`, `sort=updatedDate&order=desc` concatenadas = los 21
      ids de `pageSize=21`.
    - `page=999` → `items: []` y el mismo `total`.
    - 400 con `details` en el parámetro: `pageSize=101`, `pageSize=0`, `page=0`, `page=1e3`,
      `page=1.5`, `sort=password`, `order=up`, `q` de 101 caracteres, `color=rojo`, `page=1&page=2`,
      `q=a&q=b`.
    - manager → 200 con el sobre.
  - Las pruebas existentes que leen `GET /products` pasan a leer `items`.
- [ ] Ver el rojo: `npx jest src/common src/products` y `npm run test:e2e -- products`.
- [ ] Migración `CREATE EXTENSION IF NOT EXISTS unaccent;` y `npx prisma migrate deploy`.
      `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` sigue
      vacío (Prisma no gestiona extensiones sin su función preliminar).
- [ ] `PrismaProductRepository.list(query)`: dos consultas con el mismo `WHERE` armado con
      `Prisma.sql` (total con `count(*)`; página con `LIMIT`/`OFFSET`), unidas a `sub_categories` y
      `categories`. Búsqueda:
      `unaccent(lower(p.upc_description)) LIKE unaccent(lower(${'%' + escapeLike(text) + '%'})) ESCAPE '\'`,
      más `OR p.upc_code LIKE ${'%' + digits + '%'}` si hay `upcDigits`. Columna de orden desde
      `Record<ProductSortField, Prisma.Sql>` (`upcDescription`, `addedBy` y `modifiedBy` con
      `COLLATE "es-x-icu"`), `NULLS LAST` en `asc` y `NULLS FIRST` en `desc`, desempate `p.id` en el
      mismo sentido.
- [ ] DTO, `toPageRequest`, controlador (`@Query() query: ProductListQueryDto`,
      `@ApiOkResponse({ type: ProductPageResponse })`) y `ListProducts`. Enteros con `@Transform`
      (solo dígitos → `Number`, si no queda el valor) + `IsInt`, `Min`, `Max`; mensajes nuevos en
      `VALIDATION_MESSAGES` (`integerRange`, `oneOf`).
- [ ] Verde: `npx jest`, `npm run test:e2e`, `npm run lint`, `npm run build`.
- [ ] Commit: `feat(products): búsqueda, filtros, orden y paginado del listado`.

## Tarea 2 · Listado de usuarios

**Archivos:**
`src/users/application/{list-users.use-case.ts,user-admin-repository.port.ts,users.test-doubles.ts,users.use-cases.spec.ts}`,
`src/users/infrastructure/prisma-user-admin.repository.ts`,
`src/users/interfaces/http/{dto/users.dto.ts,users.controller.ts}`, `test/users.e2e-spec.ts`.

**Consume:** de la Tarea 1 `Page`, `PageRequest`, `SortOrder`, `UserSortField`, `ListQueryDto`,
`toPageRequest`, `PageDefaults`.

**Produce:**
`UserListQuery { q?: string; role?: string; active?: boolean; page: PageRequest<UserSortField> }`;
`UserAdminRepository.list(query: UserListQuery): Promise<Page<ManagedUserView>>`;
`ListUsers.execute(query: UserListQuery)`; `UserListQueryDto` (`role` con trim y minúsculas,
`active` `'true'`/`'false'` → booleano, otro valor 400); `UserPageResponse`.

**Pasos:**

- [ ] Rojo: unitaria (`ListUsers` pasa la consulta tal cual); e2e: sobre con `total ≥ 2`;
      `q=E2E-USERS` encuentra a los usuarios propios de la prueba; `q=_` → `total` 0; `role=manager`
      → todos manager; `active=false` → todos inactivos; `sort=username` ordenado; `active=si`,
      `sort=password` → 400 con `details`. La prueba existente que lee `GET /users` pasa a `items`.
- [ ] Implementar con Prisma: `where` (`username: { contains, mode: 'insensitive' }`,
      `role: { code }`, `active`), `orderBy` desde `Record<UserSortField, …>` más `{ id: order }`;
      total con `count` del mismo `where` en `$transaction`. Si `contains` trata `_` como comodín
      (la e2e lo dice), escapar con `escapeLike` y anotar el ruling.
- [ ] Verde: `npx jest`, `npm run test:e2e`, `npm run lint`, `npm run build`.
- [ ] Commit: `feat(users): búsqueda, filtros, orden y paginado del listado de usuarios`.

## Tarea 3 · Conteos del catálogo

**Archivos:** `src/catalog/{catalog.service.ts,catalog.controller.ts}`, `test/catalog.e2e-spec.ts`.

**Produce:** `CategoryView` y `SubCategoryView` suman `productCount: number`; mismas rutas y orden.

**Pasos:**

- [ ] Rojo (e2e): cada categoría trae `productCount`; la suma es el `total` de `GET /products`;
      `productCount` de `BEB` = `total` de `GET /products?categoryCode=BEB`; las subcategorías de
      `BEB` suman lo mismo; crear un producto de prueba en `BEB-AGU` (prefijo `0999990`, se borra en
      `afterAll`) sube en uno el de `BEB-AGU` y el de `BEB`. Las aserciones existentes con `toEqual`
      pasan a comparar `code`, `name` y `categoryCode`.
- [ ] Implementar en `CatalogService` contando en la base (`_count` de productos por subcategoría;
      la categoría suma sus subcategorías), sin bajar productos.
- [ ] Verde: `npm run test:e2e`, `npm run lint`, `npm run build`.
- [ ] Commit: `feat(catalog): cantidad de productos por categoría y subcategoría`.

## Tarea 4 · Documentación

- [ ] Contrato 1.3: sección «Listados» (parámetros, defaults, sobre, orden en español, 400, página
      fuera de rango), `GET /products` y `GET /users` con el sobre, `productCount` en 5.2, esquemas
      `Page<T>`, `ProductListQuery`, `UserListQuery`; nota para el Front (la búsqueda y los conteos
      de la maqueta pasan a la API).
- [ ] README (curl de listado y filtros), CHANGELOG, gobernanza 4.3 (listados paginados) y 4.4
      (extensión `unaccent`), `ia/` (bitácora; decisiones: sobre A, conteos A, orden en español).
- [ ] Commits: `docs(be): contrato 1.3 con listados paginados` y
      `docs(ia): bitácora de los listados paginados`.
