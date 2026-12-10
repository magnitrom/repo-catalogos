# SOL-001 · Paginado, búsqueda y orden en `GET /products` y `GET /users`

- **Fecha:** 2026-12-09
- **De:** Front · **Para:** API
- **Estado:** respuesta acordada (`{ items, total, page, pageSize }`); parámetros propuestos

## Por qué

Hoy los dos listados devuelven la lista entera (contrato, 5.3 y 5.5), y el Front busca, ordena y
pagina en el navegador. Con 111 productos funciona. Pero la carga trae todas las filas y el orden
depende de qué haya llegado. Además, la búsqueda del Front y una futura búsqueda de la API podrían
dar resultados distintos.

## Petición

`GET /products` y `GET /users` aceptan estos parámetros de consulta, todos opcionales:

| Parámetro  | Tipo              | Por defecto | Regla                                                                   |
| ---------- | ----------------- | ----------- | ----------------------------------------------------------------------- |
| `q`        | texto             | —           | Búsqueda; se recortan los espacios de los extremos. Vacío = sin filtro. |
| `page`     | entero ≥ 1        | `1`         | Página pedida.                                                          |
| `pageSize` | entero 1–100      | `10`        | Filas por página. El Front ofrece 10, 25 y 50.                          |
| `sort`     | campo de la lista | —           | Ver la tabla de campos. Sin `sort`, el orden de hoy.                    |
| `order`    | `asc` \| `desc`   | `asc`       | Solo con `sort`.                                                        |

Respuesta `200`:

```json
{ "items": [ … ], "total": 111, "page": 2, "pageSize": 10 }
```

- `total` cuenta las filas que cumplen `q`, en todas las páginas.
- Si `page` pasa de la última página, se pide responder con la última (o con la 1 si `total` es 0)
  e informarla en `page`, en lugar de un `items` vacío. El Front muestra la `page` que llega.
- Un valor fuera de regla (`pageSize=500`, `sort=password`, `order=up`) responde `400` con el
  formato de error de siempre y el campo en `fields`. No se corrige en silencio.

### Campos de `sort`

Son los nombres del contrato, no los de la interfaz.

| Listado     | Campos                                                                                     | Sin `sort`      |
| ----------- | ------------------------------------------------------------------------------------------ | --------------- |
| `/products` | `upcDescription`, `upcCode`, `categoryCode`, `subCategoryCode`, `dateAdded`, `updatedDate` | `id` ascendente |
| `/users`    | `username`, `role`, `active`, `createdAt`                                                  | antigüedad      |

- El texto se compara sin distinguir mayúsculas ni tildes (collation `es`, `numeric`).
- `upcDescription` nulo va **al final en los dos sentidos**.
- Para desempatar se usa `id`, así una fila no cambia de página entre peticiones.
- `role` ordena por el **nombre** del rol, que es lo que ve la persona, no por el código.
- `active` sigue el orden booleano (`asc`: inactivas primero). La interfaz pone primero las
  activas en ascendente y ya invierte el sentido al pedirlo.

### Semántica de `q`

Es la misma que usa hoy el Front (`productMatches` y `userMatches`), para que no cambien los
resultados al pasar la búsqueda al servidor:

- **Productos:** coincide si la descripción contiene `q`, sin mayúsculas ni tildes, **o** si
  `q`, sin espacios, son solo dígitos contenidos en `upcCode`. Así `7 75012` encuentra
  `775012…`, porque el Front muestra el UPC agrupado 1-5-5-1.
- **Usuarios:** coincide si el correo **o el nombre del rol** contienen `q`, sin mayúsculas ni
  tildes.

En PostgreSQL esto pide `unaccent` + `ILIKE`, o una columna normalizada con índice. La decisión
es de la API.

## Compatibilidad

Pedimos que, **sin ninguno de los parámetros**, la respuesta siga siendo la lista entera. Así:

- El catálogo en columnas, que necesita todos los productos para contar por categoría y
  subcategoría, sigue funcionando sin cambios.
- El Front actual no se rompe mientras se despliega.

El adaptador del Front ya envía los parámetros y acepta las dos respuestas (lista o página). Cuando
la API publique esto, se borra el respaldo en memoria.

Si la API prefiere responder siempre paginado, el catálogo necesitará conteos por categoría y
subcategoría (por ejemplo, `productCount` en `GET /categories` y en sus subcategorías) para dejar
de pedir la lista entera.

## Lo que necesita el Front para cerrar

1. Confirmar los nombres de los parámetros (`q`, `page`, `pageSize`, `sort`, `order`) o proponer
   otros: viven en `ApiListParam` y en el mapeo de campos de cada adaptador.
2. Confirmar la compatibilidad sin parámetros, o publicar los conteos del catálogo.
3. Añadir la sección al contrato (`docs/CONTRACT.md`, 5.3 y 5.5).
