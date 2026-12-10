# Plan 009 · Implementación de HU-02 (productos y catálogo)

> Ejecución inline, tarea por tarea, con TDD y commit al cerrar cada una. Rama
> `feature/hu-02-productos` (sale de `feature/hu-03-autenticacion`).

- **Fecha:** 2026-12-09
- **Proyecto:** API
- **Diseño:** `planes/008-diseno-hu-02.md` (aprobado). Se leen juntos; ante conflicto manda el
  diseño.
- **Objetivo:** CRUD de productos con sus reglas en `domain/`, catálogo de solo lectura, pruebas de
  HU-04 en la API, ADR-021 y contrato 1.2.
- **Stack:** el existente. Sin dependencias nuevas (`class-transformer` 0.5.1 ya está).

## Restricciones globales

- Gobernanza 4.2: sin literales sueltos (enums, constantes y textos en `src/common`). `domain/` y
  `application/` sin NestJS, Prisma ni HTTP (ESLint lo aplica).
- `upcCode` es **texto, no número** (ADR-013): exactamente 12 dígitos tras quitar espacios, con los
  ceros a la izquierda conservados (`010433218194`). Nunca se rellena ni se corrige; un número JSON
  se rechaza (400) porque perdería el cero inicial. **Fijo desde el alta** (ADR-021): en PUT/PATCH
  solo se acepta igual al actual.
- Códigos de categoría y subcategoría en mayúsculas tras quitar espacios, en el cuerpo y en la ruta.
- `upcDescription`: hasta 200 caracteres; vacía o solo espacios → `null`.
- Auditoría del servidor (ADR-014): alta `dateAdded = updatedDate = Clock.now()`,
  `addedBy = modifiedBy = actor.username`; edición solo `updatedDate` y `modifiedBy`; PATCH `{}` no
  toca nada.
- Orden de chequeos: DTO (400) → producto inexistente (404) → UPC distinto, referencias y
  pertenencia (400) → UPC repetido en el alta (409).
- Fechas de salida `YYYY-MM-DDTHH:mm:ssZ` (`toIsoUtc`). Gana el último que guarda.
- Las pruebas nunca modifican los 111 productos del CSV ni los usuarios del enunciado.

## Foco de revisión

1. `upcCode` enviado como número JSON (`731135748917`) → 400 con `details`, no 500 → e2e Tarea 2.
2. Códigos con minúsculas y espacios (`" beb "`, `" beb-agu "`) → se aceptan normalizados → e2e
   Tarea 2.
3. PATCH que solo cambia `categoryCode` y deja la subcategoría actual en otra categoría → 400
   `SUB_CATEGORY_MISMATCH` → unitaria Tarea 1.
4. Dos `POST` simultáneos con el mismo UPC → uno 201 y otro 409 con `details`, nunca 500 → e2e
   Tarea 2.
5. `:id` como `1e3`, `0`, `-1` o `99999999999` → 400; `:id` válido inexistente → 404 → e2e Tarea 2.

---

## Tarea 1 · Dominio, casos de uso y errores con campo

**Archivos:** `src/common/domain/domain-error.ts`, `src/common/http/global-exception.filter.ts` (+
spec), `src/common/{enums,constants,messages}/*`, `src/products/domain/*`,
`src/products/application/*` (+ specs y `products.test-doubles.ts`).

**Produce:**

- `DomainError` admite un campo opcional: `constructor(message: string, readonly field?: string)`.
  El filtro global, si `field` existe, responde `details: [{ field, message }]`.
  `InvalidUpcCodeError` declara `ProductField.UpcCode`.
- Enums:
  `ProductField { UpcDescription='upcDescription', UpcCode='upcCode', CategoryCode='categoryCode', SubCategoryCode='subCategoryCode' }`;
  `DomainErrorCode` suma `ProductNotFound`, `CategoryNotFound`, `UnknownCategory`,
  `UnknownSubCategory`, `SubCategoryMismatch`, `DuplicateUpcCode`, `UpcCodeImmutable` (valores de la
  tabla 5.4 del diseño) con su estado en `DOMAIN_ERROR_STATUS`; `Route` suma `Products='products'`,
  `ProductById='products/:id'`, `Categories='categories'`,
  `SubCategories='categories/:categoryCode/subcategories'`; `RouteParam` suma `Id='id'`,
  `CategoryCode='categoryCode'`. `InjectionToken` suma `ProductRepository`, `SubCategoryLookup`.
- Constantes: `ProductLimits = { DescriptionMax: 200, IdMax: 2_147_483_647 }`.
- Mensajes `PRODUCT_ERROR_MESSAGES` (tabla 5.4, textos exactos) en
  `common/messages/products.messages.ts`.
- `products/domain/product.ts`:
  `ProductRecord { id; upcDescription: string | null; upcCode; categoryCode; subCategoryCode; dateAdded: Date; updatedDate: Date; addedBy; modifiedBy }`;
  `ProductInput { upcDescription?: string | null; upcCode; categoryCode; subCategoryCode }`;
  `ProductPatch = Partial<ProductInput>`; `normalizeDescription(v?: string | null): string | null`;
  `assertSubCategoryBelongs(sub: { code; categoryCode }, categoryCode: string): void`.
- `products/domain/products.errors.ts`: una clase por código nuevo salvo `CategoryNotFound` (es del
  catálogo, Tarea 3), cada una con su `ProductField` cuando la tabla 5.4 lo indica.
- Puertos (`products/application`):
  `ProductRepository { list(): Promise<ProductRecord[]>; findById(id: number): Promise<ProductRecord | null>; existsByUpcCode(upc: string): Promise<boolean>; create(p: NewProduct): Promise<ProductRecord>; update(id: number, c: ProductChanges): Promise<ProductRecord>; delete(id: number): Promise<boolean> }`
  con `NewProduct { upcDescription; upcCode; subCategoryCode; dateAdded; addedBy }` (el adaptador
  usa los mismos valores para `updatedDate`/`modifiedBy`) y
  `ProductChanges { upcDescription?: string | null; subCategoryCode?: string; updatedDate: Date; modifiedBy: string }`.
  `create` lanza `DuplicateUpcCodeError` si la base rechaza el UPC; `update` lanza
  `ProductNotFoundError` si ya no existe.
  `SubCategoryLookup { findSubCategory(code: string): Promise<{ code: string; categoryCode: string } | null>; categoryExists(code: string): Promise<boolean> }`.
- Casos de uso, con `actor: Pick<Actor, 'username'>`: `ListProducts.execute()`,
  `GetProduct.execute(id)`, `CreateProduct.execute(actor, input: ProductInput)`,
  `UpdateProduct.replace(actor, id, input: ProductInput)` y
  `UpdateProduct.patch(actor, id, patch: ProductPatch)`, `DeleteProduct.execute(id)`. Todos
  devuelven `ProductRecord` (o `void` el borrado).

**Pasos:**

- [ ] Pruebas en rojo (`*.spec.ts` junto a cada archivo; dobles en memoria con el catálogo `BEB` →
      `BEB-AGU`, `BEB-JUG` y `LAC` → `LAC-LEC`, reloj fijo):
  - filtro: un `DomainError` con campo responde `details: [{ field: 'upcCode', message }]`; sin
    campo, sin `details`.
  - `CreateProduct`: guarda con `dateAdded = updatedDate = now` y
    `addedBy = modifiedBy = actor.username`; `upcDescription: '  '` → `null`; UPC repetido →
    `DuplicateUpcCodeError` (field `upcCode`); categoría inexistente → `UnknownCategoryError`;
    subcategoría inexistente → `UnknownSubCategoryError`; `LAC-LEC` con `BEB` →
    `SubCategoryMismatchError`.
  - `UpdateProduct.replace`: 404 si no existe; mismo UPC → acepta y conserva `dateAdded`/`addedBy`;
    otro UPC → `UpcCodeImmutableError` aunque ese UPC exista en otro producto; subcategoría ajena →
    mismatch.
  - `UpdateProduct.patch`: `{}` devuelve el producto sin tocar `updatedDate`/`modifiedBy`; solo
    `categoryCode: 'LAC'` sobre un producto en `BEB-AGU` → mismatch; solo
    `subCategoryCode: 'BEB-JUG'` → acepta; `upcDescription: null` → la borra; `upcCode` igual →
    acepta.
  - `GetProduct`/`DeleteProduct`: inexistente → `ProductNotFoundError`.
- [ ] Ver el rojo: `npx jest src/products src/common/http` → falla por módulos inexistentes.
- [ ] Implementar lo de **Produce**; `UpcCode.parse` valida el UPC en `CreateProduct`.
- [ ] Verde: `npx jest`, `npm run lint`.
- [ ] Commit: `feat(products): reglas y casos de uso de productos (HU-02)`.

## Tarea 2 · Adaptadores, endpoints de productos y pruebas de HU-04

**Archivos:** `prisma/schema.prisma`, migración `<timestamp>_products_audit_user_length`,
`src/products/infrastructure/*`, `src/products/interfaces/http/*`,
`src/products/products.module.ts`, `src/app.module.ts`, `test/products.e2e-spec.ts`.

**Consume:** Tarea 1 completa; de HU-03 `@RequirePermission`, `@CurrentActor`,
`ValidationFailedException`.

**Produce:** `GET/POST /products`, `GET/PUT/PATCH/DELETE /products/:id` según la tabla 5.1 del
diseño. Respuesta `ProductResponse` = `ProductRecord` con fechas por `toIsoUtc`.

**Pasos:**

- [ ] e2e en rojo (`test/products.e2e-spec.ts`). Usuarios propios `e2e-products-admin@prueba.local`
      (admin) y `e2e-products-manager@prueba.local` (manager) con `createTestUser`; UPC de prueba
      con prefijo `0999990`, que la prueba verifica libre en `beforeAll` y borra en `afterAll`:
  - `GET /products` → 200 con al menos los 111 del CSV, ordenados por `id` ascendente.
  - admin: `POST` → 201 con `addedBy = modifiedBy = e2e-products-admin@prueba.local`, `categoryCode`
    derivado y UPC con el cero inicial; `GET /products/:id` → 200; `PUT` con el mismo UPC rodeado de
    espacios → 200 y `dateAdded` igual; `PATCH { upcDescription: '' }` → `null`; `PATCH {}` → 200
    con `updatedDate` igual; `DELETE` → 204; `GET` del mismo id → 404 «El producto no existe».
  - 400 con `details`: falta `upcCode`; UPC de 11 dígitos; `upcCode` numérico; envía `addedBy`;
    envía `id`; `PATCH { categoryCode: null }`; `PUT` con otro UPC (`UPC_CODE_IMMUTABLE`);
    `subCategoryCode: 'LAC-LEC'` con `categoryCode: 'BEB'`; categoría `ZZZ` inexistente.
  - `" beb "` y `" beb-agu "` → 201 con `BEB`/`BEB-AGU`.
  - 409 con `details: [{ field: 'upcCode', … }]` al repetir un UPC; dos `POST` simultáneos con el
    mismo UPC → `[201, 409]` en cualquier orden.
  - `:id` `1e3`, `0`, `-1`, `99999999999` → 400; `2147483647` → 404.
  - HU-04: manager → 200 en `GET /products` y `GET /products/:id`; 403 en `POST`, `PUT`, `PATCH` y
    `DELETE`. Sin sesión → 401.
- [ ] Ver el rojo: `npm run test:e2e -- products` → 404 de ruta.
- [ ] Migración: `added_by` y `modified_by` a `VARCHAR(150)` (`ALTER COLUMN … TYPE`),
      `schema.prisma` con `@db.VarChar(150)`, `npx prisma generate`, `npx prisma migrate deploy`.
      Verificar sin desvío entre migraciones y esquema con `prisma migrate diff` (salida vacía).
- [ ] `PrismaProductRepository` (incluye subcategoría y categoría; `create` traduce
      `PrismaErrorCode.UniqueViolation` a `DuplicateUpcCodeError`; `update` traduce `RecordNotFound`
      a `ProductNotFoundError`; `delete` con `deleteMany` → `count > 0`) y
      `PrismaSubCategoryLookup`.
- [ ] DTO: `ProductBodyDto` (POST y PUT) y `ProductPatchDto`. `@Transform` quita espacios y pasa los
      códigos a mayúsculas; `upcCode` con `IsString` + `Matches(Patterns.UpcCode)`. En el PATCH, los
      tres obligatorios usan `ValidateIf(v !== undefined)` (no `IsOptional`, que dejaría pasar
      `null`). Mensajes nuevos en `VALIDATION_MESSAGES` (`upcCode`, `positiveInteger`).
- [ ] `ProductIdPipe`: entero decimal positivo ≤ `ProductLimits.IdMax`, si no
      `ValidationFailedException` con `details` en `id`.
- [ ] `ProductsController` (`@Controller()`, rutas de `Route`, permisos `products:*`, OpenAPI) y
      `ProductsModule` (importa `AuthModule` para `Clock`; registra en `AppModule`).
- [ ] Verde: `npx jest`, `npm run test:e2e`, `npm run lint`, `npm run build`. `db:load` sigue dando
      «0 insertados, 111 ya existentes».
- [ ] Commit: `feat(products): endpoints de productos con auditoría y UPC fijo (HU-02, HU-04)`.

## Tarea 3 · Catálogo de solo lectura

**Archivos:** `src/catalog/catalog.service.ts`, `catalog.controller.ts`, `catalog.module.ts`,
`catalog.errors.ts`, `src/app.module.ts`, `test/catalog.e2e-spec.ts`.

**Produce:** `CatalogService.listCategories(): Promise<{ code; name }[]>` y
`listSubCategories(categoryCode: string): Promise<{ code; name; categoryCode }[]>` (normaliza el
código; lanza `CategoryNotFoundError` si no existe), ambos ordenados por código. Servicio simple con
`PrismaService` (D-02).

**Pasos:**

- [ ] e2e en rojo: `GET /categories` → 200 con los 5 códigos `BEB, LAC, LIM, PAN, SNK` en ese orden
      y `name` igual al código; `GET /categories/BEB/subcategories` →
      `BEB-AGU, BEB-ENE, BEB-GAS,     BEB-JUG` con `categoryCode: 'BEB'`;
      `/categories/%20beb%20/subcategories` → igual; `/categories/ZZZ/subcategories` → 404 «La
      categoría no existe»; manager → 200; sin sesión → 401.
- [ ] Ver el rojo, implementar, verde: `npm run test:e2e`, `npm run lint`, `npm run build`.
- [ ] Commit: `feat(catalog): categorías y subcategorías de solo lectura (HU-02)`.

## Tarea 4 · Documentación

- [ ] ADR-021 «El UPC no se edita» (API) y espejo en el Front; índices de ambos.
- [ ] Contrato 1.2: UPC fijo (409 solo en POST), 400 por referencias del cuerpo, normalización,
      PATCH `{}` y `null`, `:id` inválido, mensajes 404/409, «gana el último que guarda».
- [ ] README: sección de productos y catálogo con curl; fila 18 en «Diferencias con el enunciado»;
      filas en «Supuestos y decisiones» (auditoría de 150, último que guarda). CHANGELOG (HU-02 y
      HU-04 en la API). Gobernanza 4.3 (errores) y 4.4 (`added_by`/`modified_by` 150). CONTEXT.md
      (UPC fijo desde el alta).
- [ ] `ia/`: bitácora y decisiones (UPC fijo C, nacido de la revisión del diseño; 400 en referencias
      del cuerpo; concurrencia A).
- [ ] Commits: `docs(be): ADR-021 y contrato 1.2 de productos (HU-02)` y
      `docs(ia): bitácora de la implementación de HU-02`.
