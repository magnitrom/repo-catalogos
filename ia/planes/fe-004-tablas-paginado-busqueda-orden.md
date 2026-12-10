# Plan FE-004 · Tablas: paginado, búsqueda rápida, orden y acciones

- **Fecha:** 2026-12-09
- **Proyecto:** Front
- **Estado:** implementado y verificado en el navegador; paginado de la API pendiente (SOL-001)

## 1. Dónde se busca, ordena y pagina

| Opción                                 | Problema                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| En la pantalla, sobre la lista cargada | Era lo natural sin API paginada. Con `{ items, total, page, pageSize }` acordado, la pantalla tendría que cambiar el día que la API pagine. |
| **Por el puerto**                      | Elegida: `search(query: TableQuery) → Page`. La pantalla no sabe quién pagina.                                                              |

- `core/shared/domain/table-query.ts`: `TableQuery` (búsqueda, orden, página, tamaño), `Page` con la
  forma de la API, y funciones puras `sortItems`, `paginate`, `queryTable`, `pageWindow`.
- Las reglas de cada listado están en su dominio (`PRODUCT_TABLE_RULES`, `USER_TABLE_RULES`): la
  misma regla de búsqueda que se pide a la API en SOL-001.
- Maquetación: `queryTable` sobre los datos en memoria, con la respuesta de la API paginada.
- HTTP: envía `?q&page&pageSize&sort&order`, traduce cada columna al campo del contrato y, si llega
  la lista entera (contrato actual), la pagina con las mismas reglas. Es un respaldo de transición
  que se borra cuando la API publique el cambio.
- `GET /products` entero sigue en el puerto (`list`): el catálogo cuenta por categoría.

## 2. Estado en la URL

`useTableQuery` lee y escribe `?q&sort&order&page&size` con `router.replace`. Se puede compartir y
recargar, y los valores por defecto no se escriben. Una búsqueda o un cambio de tamaño vuelve a la
página 1. La búsqueda de Productos comparte `?q=` con el buscador del encabezado, así que los dos
quedan sincronizados.

## 3. Cuántas peticiones

El buscador del encabezado escribe `?q=` con cada tecla. Con paginado en el servidor, cada tecla
sería una petición y un destello del spinner. `useSettledQuery` espera 250 ms solo cuando cambia la
búsqueda; página, orden y tamaño salen enseguida. Mientras llega la página nueva se ve la anterior,
sin volver al esqueleto.

## 4. Orden

- Tres estados por columna: ascendente, descendente y orden de la API. Sin el tercero, el orden por
  `id` (que no es una columna visible) no tendría vuelta.
- `aria-sort` en la celda anuncia el sentido; la flecha lo muestra.
- Estable: a igual valor manda el orden de llegada, y la descripción vacía va al final en los dos
  sentidos.
- En pantallas con tarjetas no hay encabezados: el orden se elige con un selector y un botón de
  sentido.

## 5. Acciones de fila

- El hover anterior era `bg-surface-2`, el mismo fondo que toma la fila con el cursor, así que sobre
  una fila resaltada el botón no cambiaba. Las variantes `row` y `rowDanger` usan borde y fondo
  blanco, y rojo para eliminar.
- `Tooltip` sin dependencias: aparece con 300 ms de pausa al pasar el cursor (cruzar la tabla no lo
  enciende) y sin pausa con el teclado. Es `aria-hidden` porque el control ya tiene su `aria-label`,
  y reemplaza al `title`, que mostraba un segundo globo.
- Las clases que chocan (`h-9` frente a `h-10`, `px-3` frente a `pl-9`) no se resuelven con un orden
  fiable en Tailwind. Se evitó pasarlas por `className` y se usaron los tamaños estándar (44 px,
  mejor área táctil) o contenedores con ancho.

## 6. Riesgos y cómo se cubren

| Riesgo                                             | Cobertura                                                                          |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Búsqueda distinta entre Front y API                | SOL-001 pide la regla exacta de `productMatches` y `userMatches`.                  |
| Filas que saltan de página entre peticiones        | SOL-001 pide desempatar por `id`; el orden en memoria es estable.                  |
| Página fuera de rango tras eliminar la última fila | Se responde la última página y la pantalla muestra la `page` que llega.            |
| Respaldo de usuarios sin nombres de rol            | Busca y ordena por código del rol hasta que la API pagine por nombre (SOL-001).    |
| Pantallas ocultas por `<Activity>` (Next 16)       | La prueba cuenta solo filas visibles; los efectos de la pantalla oculta no corren. |

## 7. Pendiente

- Respuesta de la API a SOL-001: nombres de parámetros, compatibilidad sin parámetros o conteos del
  catálogo, y la sección del contrato.
- Borrar el respaldo en memoria del adaptador HTTP cuando la API publique.
- Pruebas unitarias de `table-query.ts` (funciones puras, sin DOM).
