# Plan 008 · Diseño de HU-02: productos y catálogo (API)

**Proyecto:** API (`be-catalogos-productos/`) · **Rama:** `feature/hu-02-productos`, desde
`feature/hu-03-autenticacion` · **Parte de:** diseño 004, sección 8, y contrato 1.1.

## 1. Intención

Un admin crea, edita y elimina productos; un manager y el Front los consultan junto con las
categorías y subcategorías para armar los selects. Es la historia que más usa el evaluador: debe
poder probarla con curl en minutos y ver cada regla del enunciado cumplida (obligatorios 400, Id
inexistente 404, UPC único, categoría y subcategoría coherentes).

## 2. Objetivos, no objetivos y anti-objetivos

| Objetivos                                                        | No objetivos                                  | Anti-objetivos (fracaso aunque funcione)                    |
| ---------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------- |
| CRUD de productos según el contrato, con sus reglas en `domain/` | CRUD de categorías y subcategorías            | Un UPC repetido en la base, aunque dos altas compitan       |
| Catálogo de solo lectura para los selects                        | Paginación, búsqueda, filtros u ordenamientos | Auditoría tomada del cliente                                |
| Pruebas de HU-04 en la API (manager: 403 al escribir)            | Detección de ediciones concurrentes           | Un producto en una subcategoría de otra categoría           |
| Contrato 1.2 y OpenAPI al día                                    | Borrado lógico                                | `domain/` o `application/` importando NestJS, Prisma o HTTP |
| UPC fijo desde el alta (ADR-021)                                 | Corregir un UPC sin recrear el producto       | Un `db:load` que duplique un producto editado               |

## 3. Restricciones

- Gobernanza de la API (capas, literales en `src/common/{enums,constants,messages}`, sección 4.3).
- ADR-010 (eliminar con DELETE), 013 (UPC texto de 12 dígitos), 014 (auditoría del servidor), 015
  (unicidad en la API y la base). Diferencias con el enunciado ya documentadas: no hay ADR nuevos.
- Lo construido en HU-03: `SessionGuard` global, `@RequirePermission`, `@CurrentActor`, formato
  único de error, `ValidationPipe` con `whitelist` y `forbidNonWhitelisted`, OpenAPI en `/docs`.
- Esquema existente: `products.sub_category_id` (la categoría se deriva por la subcategoría),
  `uq_products_upc_code`, `chk_products_upc_code`, `added_by`/`modified_by` de 100 caracteres.
- El Front está en marcha contra el contrato: todo cambio de contrato se anota en su versión.
- **`added_by` y `modified_by` pasan de 100 a 150 caracteres** (llamada del constructor tras la
  revisión): `POST /users` admite usuarios de hasta 150 y la auditoría guarda el usuario completo
  (ADR-014). Migración `products_audit_user_length`, sin pérdida de datos; gobernanza 4.4.

## 4. Enfoques considerados

| Enfoque                                              | Veredicto                                                                                     |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **`products` hexagonal y `catalog` servicio simple** | **Elegido.** Lo fija la gobernanza (D-02): `products` tiene reglas; `catalog` solo lee.       |
| Controlador con Prisma directo                       | Descartado: rompe la regla de capas que ESLint aplica.                                        |
| Librería genérica de CRUD                            | Descartado: la regla de subcategoría y la auditoría del servidor quedarían fuera de su molde. |

Ediciones concurrentes (decisión de la persona, opción A): **gana el último que guarda**. El
contrato no cambia por esto; se registra como límite conocido en el README.

UPC al editar (decisión de la persona, opción C, tras la revisión del diseño): la carga reconoce los
productos por su UPC, así que editar el UPC de un producto del CSV haría que el siguiente `db:load`
reinsertara el original (dos productos). Opciones: A permitirlo y documentarlo; B fijar solo el UPC
de los productos del CSV; **C fijar el UPC de todos los productos desde su alta**. Elegida C: el UPC
es la identidad del producto (su código de barras), una sola regla para todos y la carga no puede
duplicar. Costo: corregir un UPC mal escrito exige eliminar y crear de nuevo, y se pierden fecha y
usuario de alta. Es un desvío del enunciado: ADR-021.

## 5. Lo decidido

### 5.1 Endpoints (contrato 1.1, sección 5.2 y 5.3)

| Método | Ruta                                      | Permiso           | Respuesta           |
| ------ | ----------------------------------------- | ----------------- | ------------------- |
| GET    | `/categories`                             | `catalog:read`    | 200 `Category[]`    |
| GET    | `/categories/:categoryCode/subcategories` | `catalog:read`    | 200 `SubCategory[]` |
| GET    | `/products`                               | `products:read`   | 200 `Product[]`     |
| GET    | `/products/:id`                           | `products:read`   | 200 `Product`       |
| POST   | `/products`                               | `products:create` | 201 `Product`       |
| PUT    | `/products/:id`                           | `products:update` | 200 `Product`       |
| PATCH  | `/products/:id`                           | `products:update` | 200 `Product`       |
| DELETE | `/products/:id`                           | `products:delete` | 204                 |

`Product` =
`{ id, upcDescription, upcCode, categoryCode, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy }`,
fechas `YYYY-MM-DDTHH:mm:ssZ` (`toIsoUtc`). `GET /products` devuelve todo, ordenado por `id`.
Categorías y subcategorías ordenadas por código; `name` igual al código.

### 5.2 Entrada y normalización (llamadas del constructor, aceptadas)

- Campos del cuerpo: `upcDescription`, `upcCode`, `categoryCode`, `subCategoryCode`. Cualquier otro
  (incluidos los cuatro de auditoría, `id` o `token`) → 400 por campo desconocido.
- Se quitan los espacios alrededor de todos los textos.
- `categoryCode` y `subCategoryCode` pasan a mayúsculas (como la carga inicial). El código de la
  ruta de subcategorías también.
- `upcCode`: tras quitar espacios, exactamente 12 dígitos; sin rellenar ceros ni otra corrección
  (ADR-013). Si no → 400 con `details` en `upcCode`.
- `upcDescription`: opcional, hasta 200 caracteres; vacía (o solo espacios) se guarda como `null`.
- POST y PUT exigen `upcCode`, `categoryCode` y `subCategoryCode`; PUT reemplaza los campos
  editables (`upcDescription` ausente o `null` queda `null`). PATCH acepta cualquier subconjunto; lo
  que no viene no cambia.
- **UPC fijo desde el alta (ADR-021):** en PUT y PATCH, `upcCode` se acepta solo si es igual al
  actual (tras normalizar), para que el Front pueda reenviar el formulario completo; distinto → 400
  `UPC_CODE_IMMUTABLE`.
- `:id` que no es un entero positivo dentro del rango de `int4` → 400.
- En PATCH, `null` explícito en `upcCode`, `categoryCode` o `subCategoryCode` → 400 (son
  obligatorios); en `upcDescription`, `null` la borra.

### 5.3 Reglas de negocio (en `domain/` y casos de uso)

- **Subcategoría coherente:** la subcategoría debe pertenecer a la categoría. En PATCH se valida la
  combinación resultante: si solo cambia `categoryCode`, la subcategoría actual debe pertenecer a la
  nueva; si solo cambia `subCategoryCode`, debe pertenecer a la categoría actual.
- **Referencias del cuerpo (llamada aceptada, cambia el contrato):** categoría o subcategoría
  inexistente → **400**, no 404, con `details` en el campo. Mismo criterio que `UNKNOWN_ROLE` en
  HU-03: la ruta existe, lo que falla es un dato. El 404 queda para `/products/:id` y
  `/categories/:categoryCode/subcategories` inexistentes.
- **UPC único:** solo puede chocar en el alta (al editar no cambia). El caso de uso consulta antes y
  el adaptador traduce la violación de `uq_products_upc_code` al mismo error por si dos altas
  compiten. 409 «El código UPC ya existe» con `details: [{ field: "upcCode", … }]`.
- **Auditoría (ADR-014):** al crear, `dateAdded = updatedDate = Clock.now()` y
  `addedBy = modifiedBy = actor.username`. Al editar (PUT o PATCH con al menos un campo), solo
  `updatedDate` y `modifiedBy`. PATCH `{}` responde 200 con el producto sin tocar la auditoría.
  `sourceId` lo conserva la base y no se expone.
- **Orden de los chequeos (llamada del constructor tras la revisión):** validación del DTO (400) →
  producto inexistente (404) → UPC distinto al actual, referencias y pertenencia (400) → UPC
  repetido en el alta (409).
- **Borrado:** físico, 204; inexistente → 404. Un producto del CSV borrado reaparece con el
  siguiente `db:load` (decisión ya registrada en el README).

### 5.4 Errores nuevos (`DomainErrorCode`, textos en `common/messages`)

| Código                      | HTTP | Campo en `details` | Mensaje                                                                    |
| --------------------------- | ---- | ------------------ | -------------------------------------------------------------------------- |
| `PRODUCT_NOT_FOUND`         | 404  | —                  | El producto no existe                                                      |
| `CATEGORY_NOT_FOUND`        | 404  | —                  | La categoría no existe                                                     |
| `UNKNOWN_CATEGORY`          | 400  | `categoryCode`     | La categoría indicada no existe                                            |
| `UNKNOWN_SUB_CATEGORY`      | 400  | `subCategoryCode`  | La subcategoría indicada no existe                                         |
| `SUB_CATEGORY_MISMATCH`     | 400  | `subCategoryCode`  | La subcategoría no pertenece a la categoría indicada                       |
| `DUPLICATE_UPC_CODE`        | 409  | `upcCode`          | El código UPC ya existe                                                    |
| `UPC_CODE_IMMUTABLE`        | 400  | `upcCode`          | El código UPC no se puede modificar; elimina el producto y créalo de nuevo |
| `INVALID_UPC_CODE` (existe) | 400  | `upcCode`          | El de `ERROR_MESSAGES.invalidUpcCode`                                      |

Los errores de dominio con campo deben llegar con `details`. Hoy el filtro global solo arma
`details` para la validación de DTO: se amplía para que un `DomainError` pueda declarar su campo.

### 5.5 Arquitectura

- `products/domain`: `UpcCode` (existe), errores, regla de pertenencia de subcategoría, armado de la
  auditoría.
- `products/application`: puertos `ProductRepository` (listar, buscar por id, buscar por UPC, crear,
  actualizar, borrar) y `SubCategoryLookup` (subcategoría por código con el código de su categoría;
  existencia de categoría por código), más `Clock` de `common`. Casos de uso `ListProducts`,
  `GetProduct`, `CreateProduct`, `UpdateProduct` (PUT y PATCH: PUT pasa los cuatro campos) y
  `DeleteProduct`. Recibe el `Actor` de HU-03 para la auditoría.
- `products/infrastructure`: adaptadores Prisma; `SubCategoryLookup` lee las tablas del catálogo.
- `products/interfaces/http`: controlador, DTO (`class-validator`, `class-transformer` para trim y
  mayúsculas), respuestas OpenAPI.
- `catalog`: servicio simple (`CatalogService` con Prisma) y controlador; sin capas (D-02).

### 5.6 Pruebas

- **Unitarias** (repositorio en memoria, reloj fijo): creación con auditoría; UPC repetido en el
  alta; PUT y PATCH con el mismo UPC (acepta) y con otro (`UPC_CODE_IMMUTABLE`, también si ese otro
  UPC ya existe: gana el 400); subcategoría ajena en POST, PUT y PATCH (cambio solo de categoría y
  solo de subcategoría); categoría o subcategoría inexistente; PATCH `{}` sin tocar auditoría;
  edición que conserva `dateAdded`/`addedBy`; 404 de producto; `upcDescription` vacía → `null`.
- **e2e** (`test/products.e2e-spec.ts` y `test/catalog.e2e-spec.ts`): flujo admin crear → leer → PUT
  → PATCH → DELETE → 404; 400 por obligatorio, por UPC de 11 dígitos y por campo de auditoría
  enviado; 409 con `details` en el alta; 400 al cambiar el UPC en PUT y en PATCH; 400 por
  subcategoría ajena; `:id` no numérico → 400; el UPC con cero inicial se conserva; **HU-04**:
  manager 200 en GET y 403 en POST, PUT, PATCH y DELETE; sin sesión 401. Productos de prueba con UPC
  propios (prefijo reservado) que se borran en `afterAll`; nunca tocan los 111 del CSV.

### 5.7 Documentación que cambia

- ADR-021 «El UPC no se edita» en la API y espejo en el Front (el campo es de solo lectura al
  editar); fila 18 en «Diferencias con el enunciado» del README.
- Contrato 1.2: UPC fijo desde el alta (el 409 queda solo en POST); 400 por categoría o subcategoría
  inexistente en el cuerpo; normalización de la entrada; PATCH `{}`; `:id` no numérico; mensajes de
  404 y 409; «gana el último que guarda».
- README de la API: sección de productos y catálogo con curl; límite de ediciones concurrentes.
- CHANGELOG (HU-02 y HU-04 en la API), gobernanza 4.3 si cambia algo de la tabla de errores.
- `ia/`: bitácora y decisiones (concurrencia A; 400 en referencias del cuerpo; UPC fijo, C, surgido
  de la revisión del diseño por un agente).

## 6. Queda a criterio del constructor

Nombres internos dentro de la convención; si `UpdateProduct` recibe un modo PUT/PATCH o dos métodos;
cómo declara su campo un `DomainError` para el filtro; el prefijo de UPC de las pruebas e2e; textos
de mensajes de validación no listados; si `CatalogService` usa `PrismaService` directo o un
repositorio pequeño.
