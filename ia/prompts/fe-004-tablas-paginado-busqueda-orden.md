# FE-004 · Tablas: paginado, búsqueda rápida, orden y acciones con tooltip

- **Fecha:** 2026-12-09
- **Fase:** Pulido de la interfaz del Front
- **Proyecto:** Front

El plan está en `planes/fe-004-tablas-paginado-busqueda-orden.md`; las decisiones, en F-19 a F-22 de
`decisiones.md`; la solicitud a la API, en
`fe-catalogos-productos/docs/solicitudes/SOL-001-paginado-busqueda-orden.md`.

## Prompts (literales, en orden)

> A las tablas haremos unas mejoras, agregaremos el paginado y un input de busqueda rapido, si no
> está lo solicitaremos al BE, adicional a los botones de acción por linea le agregaremos hover y
> tooltip, agregaremos que cada columna tenga sort

La IA revisó el contrato: `GET /products` y `GET /users` devuelven la lista entera, sin paginado,
búsqueda ni orden. Empezó a resolverlo en el navegador.

> El backend lo mandará asó { items, total, page, pageSize },

Con la respuesta acordada, la IA cambió el enfoque: la búsqueda, el orden y la página viajan por el
puerto hasta el adaptador, y la pantalla no sabe si pagina la API o la maquetación.

## Resultado

- Productos y Usuarios con buscador rápido, orden por cada columna en tres estados (ascendente,
  descendente y orden de la API), paginado de 10, 25 o 50 filas, y todo el estado en la URL.
- `TableQuery` y `Page` en `core/shared/domain`, con la forma exacta de la respuesta de la API. El
  adaptador de maquetación responde igual que la API paginada; el HTTP envía los parámetros y,
  mientras la API devuelva la lista, la pagina en memoria con las mismas reglas.
- Acciones de fila con dos variantes de botón (`row`, `rowDanger`) y un `Tooltip` que reemplaza al
  `title` nativo.
- Solicitud SOL-001 a la API con parámetros, semántica de la búsqueda, campos de orden, desempate,
  validación y compatibilidad.
- Verificado en Edge sin interfaz: 10 filas y 12 páginas de 111 productos, página 2, orden A→Z
  comprobado y el ciclo de tres clics, búsqueda sincronizada con el encabezado sin perder el foco,
  Escape, 25 por página, tooltip con pausa y hover distinto de la fila, Usuarios contra la API real
  y 375 px sin desborde.
