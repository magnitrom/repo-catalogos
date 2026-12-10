# Plan 010 · Diseño de búsqueda, paginado y orden en los listados (API)

**Proyecto:** API (`be-catalogos-productos/`) · **Rama:** `feature/listados-paginados`, desde
`feature/hu-02-productos` · **Parte de:** HU-02 (listado de productos) y HU-03 (administración de
usuarios) · **Contrato:** 1.2 → 1.3.

## 1. Intención

Que las pantallas de listado del Front busquen, filtren, ordenen y paginen en la API en lugar de
bajar todo y filtrar en memoria. Hoy `GET /products` y `GET /users` devuelven todas las filas
ordenadas por `id` (diseño 008: «paginación, búsqueda, filtros u ordenamientos» era no objetivo).
Con 111 productos funciona, pero no escala, y el Front no puede ordenar por otra columna sin repetir
lógica que ya existe en la base.

## 2. Objetivos, no objetivos y anti-objetivos

| Objetivos                                               | No objetivos                                       | Anti-objetivos (fracaso aunque funcione)                    |
| ------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------- |
| `GET /products` con búsqueda, filtros, orden y paginado | Paginar categorías, subcategorías, roles, permisos | Un parámetro del cliente interpolado en SQL                 |
| `GET /users` con el mismo esquema                       | Búsqueda difusa o por relevancia                   | Un orden no determinista: la misma fila en dos páginas      |
| Respuesta con el total para numerar páginas             | Paginado por cursor («cargar más»)                 | Una búsqueda que no encuentra «Azúcar» al escribir «azucar» |
| Parámetros inválidos → 400 con `details`, como el resto | Índices de texto (trigramas): 111 filas            | Que `%` o `_` en la búsqueda actúen como comodines          |
| Contrato 1.3 y OpenAPI al día                           | Adaptar el Front (lo hace su sesión con el 1.3)    | `domain/` o `application/` importando NestJS, Prisma o HTTP |

## 3. Enfoques considerados

| Enfoque                                                | Veredicto                                                                                 |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| **A. Sobre `{ items, total, page, pageSize }`**        | **Elegido por la persona.** Todo lo que la tabla necesita en un objeto. Rompe el arreglo. |
| B. Arreglo con el total en la cabecera `X-Total-Count` | Descartado: el Front lee la cabecera aparte y hay que exponerla en CORS.                  |
| C. Paginado por cursor                                 | Descartado: la pantalla numera páginas; con 111 filas el offset no cuesta.                |

Romper el arreglo es aceptable: el Front sigue en maqueta y lee de datos simulados.

## 4. Lo decidido

### 4.1 Respuesta común

`Page<T> = { items: T[]; total: number; page: number; pageSize: number }`. `total` cuenta las filas
que cumplen la búsqueda y los filtros, sin paginar. Una página más allá de la última responde 200
con `items: []` y el `total` real.

### 4.2 Parámetros comunes (query string)

| Parámetro  | Regla                                                                                 | Por defecto |
| ---------- | ------------------------------------------------------------------------------------- | ----------- |
| `page`     | Entero decimal ≥ 1 y ≤ 2147483647                                                     | `1`         |
| `pageSize` | Entero decimal de 1 a 100                                                             | `20`        |
| `q`        | Texto de hasta 100 caracteres; se quitan los espacios alrededor; vacío = sin búsqueda | —           |
| `sort`     | Uno de los campos ordenables del recurso                                              | `id`        |
| `order`    | `asc` o `desc`                                                                        | `asc`       |

- Un parámetro desconocido o inválido → 400 con `details` en ese parámetro (el `ValidationPipe`
  global ya rechaza los no declarados).
- Entero decimal = solo dígitos: `1e3`, `1.5`, `-1` y `0x10` son 400 (misma lección que `:id` en
  HU-02).
- Desempate siempre por `id` en el mismo sentido que `order`, para que el orden sea estable.
- Los `null` van al final en `asc` y al principio en `desc` (`NULLS LAST` / `NULLS FIRST`; es lo que
  hace PostgreSQL por defecto en `asc`, se fija explícito en ambos).

### 4.3 `GET /products`

- **Búsqueda `q`:** igual que la maqueta del Front. Coincide si la descripción contiene `q` sin
  distinguir mayúsculas ni tildes («azucar» encuentra «Azúcar»), **o** si `q` sin espacios son solo
  dígitos y el UPC los contiene («0104» encuentra `010433218194`). `%`, `_` y `\` se escapan: se
  buscan literales.
- **Filtros:** `categoryCode` y `subCategoryCode`, exactos tras quitar espacios y pasar a mayúsculas
  (como el cuerpo). Un código que no existe devuelve una página vacía (200): un filtro no es una
  referencia que se guarde.
- **Orden:** `id`, `upcCode`, `upcDescription`, `categoryCode`, `subCategoryCode`, `dateAdded`,
  `updatedDate`, `addedBy`, `modifiedBy`.
- **Tildes:** extensión `unaccent` de PostgreSQL, creada por migración
  (`CREATE EXTENSION IF NOT EXISTS unaccent`). Comparación
  `unaccent(lower(...)) LIKE unaccent(lower(...))`. Prisma no expresa `unaccent`: el adaptador arma
  la consulta con `Prisma.sql` y parámetros enlazados; la columna de orden sale de una tabla fija
  (`ProductSortField` → columna SQL), nunca del texto del cliente.

### 4.4 `GET /users`

- **Búsqueda `q`:** el usuario contiene `q` sin distinguir mayúsculas (`contains`, `insensitive`).
- **Filtros:** `role` (código exacto, minúsculas como se guardan) y `active` (`true` o `false`; otro
  valor → 400).
- **Orden:** `id`, `username`, `role`, `active`, `createdAt`.
- Prisma alcanza: sin SQL crudo.

### 4.5 Arquitectura

- `common/enums`: `SortOrder { Asc = 'asc', Desc = 'desc' }`, `ProductSortField`, `UserSortField`,
  `ListQueryParam` (nombres de los parámetros, para `details`).
- `common/constants`: `PageDefaults = { Page: 1, PageSize: 20, PageSizeMax: 100, SearchMax: 100 }`.
- `common/domain/page.ts`: `Page<T>` y `PageRequest { page; pageSize; sort; order }` sin
  dependencias.
- `products/application`: `ProductListQuery` (búsqueda, filtros y `PageRequest`);
  `ProductRepository.list(query): Promise<Page<ProductRecord>>` sustituye a `list()`.
  `ListProducts.execute(query)`.
- `users/application`: lo mismo con `UserListQuery` y `UserAdminRepository.list(query)`.
- `interfaces/http`: DTO de query por recurso (`ProductListQueryDto`, `UserListQueryDto`) con una
  base común para `page`, `pageSize`, `q`, `sort` y `order`; respuesta OpenAPI con el sobre.
- La normalización de `q` (espacios, dígitos del UPC) es regla de producto: vive en
  `products/domain` y se prueba unitaria.

### 4.6 Pruebas

- **Unitarias:** normalización de la búsqueda (vacía, solo espacios, dígitos con espacios), casos de
  uso con el repositorio en memoria (pasan la consulta tal cual).
- **e2e productos:** sin parámetros → `page 1`, `pageSize 20`, `total ≥ 111`, 20 ítems ordenados por
  `id`; `pageSize=5&page=2` → ítems 6 a 10 del orden por `id`; `q=azucar` encuentra «Azúcar»;
  `q=0104` encuentra el UPC `010433218194`; `q=%` no devuelve todo; filtro por `categoryCode=beb` y
  por subcategoría; `sort=updatedDate&order=desc` ordenado; `sort=upcDescription` con `null` al
  final; página fuera de rango → `items []`; `pageSize=101`, `page=0`, `page=1e3`, `sort=password`,
  `order=up`, parámetro desconocido → 400 con `details`; manager 200.
- **e2e usuarios:** sobre, `q`, filtros `role` y `active`, orden por `username`, 400 en `active=si`.
- Las e2e existentes que leen `GET /products` y `GET /users` pasan a leer `items`.

### 4.7 Documentación

- Contrato 1.3: sección de listados (parámetros, sobre, 400), esquemas `Page<T>`,
  `ProductListQuery`, `UserListQuery`; nota para el Front: la búsqueda de la maqueta pasa a la API.
- README (curl de ejemplo), CHANGELOG, gobernanza 4.3 (listados paginados) e `ia/`.
- No hay ADR: no se desvía del enunciado (pide un listado; no fija su forma).

## 5. Queda a criterio del constructor

Nombres internos dentro de la convención; si la base común de los DTO de query es clase abstracta o
mezcla; si el total sale de `count(*) OVER()` en la misma consulta o de una segunda; cómo se
documenta el sobre genérico en OpenAPI; mensajes de validación no listados.
