# Plan FE-008 · Catálogo con datos de la base y nuevo diseño

- **Fecha:** 2026-12-09
- **Proyecto:** Front
- **Estado:** implementado; verificado contra la API y la base en Edge (escritorio y 375 px)

## 1. Por qué no salían datos de la base

| Comprobación                          | Resultado                                                           |
| ------------------------------------- | ------------------------------------------------------------------- |
| Rutas de la API que corría            | Solo auth, usuarios, roles, permisos y health                       |
| `src/` de la API en la rama del Front | Sin módulo de catálogo: solo `products/domain/upc-code.ts`          |
| Ramas de la API                       | `hu-02-productos`, `listados-paginados` y `cierre-entrega` lo traen |
| Migraciones de esas ramas en la base  | Ya aplicadas; 111 productos y 5 categorías cargados por la CLI      |

El Front ya tenía los adaptadores HTTP, pero apagados (`NEXT_PUBLIC_CATALOG_SOURCE=mock`). Además,
el contrato cambió en 1.3: `GET /products` responde una página de 20, no la lista entera, y
`/categories` trae `productCount`. Con `api` encendido, el catálogo habría mostrado 20 productos y
conteos falsos.

## 2. Datos

- `Category` y `SubCategory` suman `productCount`; la maquetación lo calcula igual.
- `ProductsGateway.list()` (lista entera para contar en el Front) se reemplaza por
  `listIn({ categoryCode, subCategoryCode? })`. El adaptador HTTP pide páginas de 100 ordenadas por
  descripción y, si hay más de una, las restantes en paralelo.
- Los casos de uso de productos reciben `onWrite`; la raíz de composición pasa `catalog.clearCache`.
  Los conteos cambian con cada alta o baja, y descartarlos en un solo lugar evita que cada pantalla
  tenga que acordarse.
- `useScopedProducts` marca la lista como atrasada mientras llega la del nuevo alcance: se atenúa en
  vez de volver al esqueleto.

## 3. Diseño

| Problema de la captura                         | Cambio                                                                 |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| Dos columnas vacías hasta elegir               | Sin categoría en la URL se abre la primera                             |
| Mucho blanco a la derecha                      | Panel único: encabezado, pestañas de subcategoría y lista a todo ancho |
| Categorías sin contexto                        | Barra con la parte del catálogo de cada una                            |
| No se veía de dónde salían los datos           | Franja «Datos de la base» / «Datos de maquetación» con la última carga |
| Sin acceso a la carga masiva desde el catálogo | «Historial de cargas» y «Carga masiva» en la misma franja              |

En móvil, las categorías y las pestañas son filas desplazables. Los textos para lector de pantalla
de las pestañas desbordaban la página 232 px: el contenedor con scroll no era el bloque contenedor
de esos `absolute`, y se corrigió con `relative`.

## 4. Verificación

- BEB 38, LAC 28, LIM 15, PAN 12 y SNK 18, iguales a la base; «Todas» lista 38 filas y BEB-AGU 10.
- El filtro sin coincidencias muestra el aviso; cambiar de categoría lista sus productos.
- 375 px sin desborde horizontal, sin errores en consola; `tsc`, ESLint y `next build` limpios.
