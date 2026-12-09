# ADR-016 · Carga del CSV con cuarentena

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE · **HU:** HU-01

## Enunciado

Se cargan todas las filas del archivo tal como vienen, porque es la fuente oficial del negocio y no
queremos perder ningún registro.

## Decisión

Se normaliza lo recuperable (espacios, formatos de fecha, UPC con ceros faltantes solo si es
inequívoco) y se carga lo válido. Lo inválido se rechaza con número de fila y motivo. Un UPC
duplicado se resuelve a favor de la primera aparición; las siguientes se rechazan. Una subcategoría
que no pertenece a su categoría se rechaza. El resumen informa categorías, subcategorías y productos
cargados y filas rechazadas por motivo, y deja el detalle en un archivo de reporte.

## Por qué

Insertar todo tal cual choca con el UPC único y con los tipos de fecha. El CSV tiene 20 filas
defectuosas (ver `ia/planes/003-conflictos-enunciado.md`): Ids y UPC duplicados, UPC de 11 dígitos,
en notación científica, con letra O o con espacios, columnas desplazadas por una coma sin comillas,
campos vacíos, subcategoría de otra categoría, códigos en minúsculas, fechas inválidas y una
modificación anterior al alta.

## Consecuencias en la API

- `LoadCatalog` devuelve `LoadSummary { categories, subCategories, products, rejected[] }`.
- Reporte en `reports/load-<fecha>.json` (carpeta ignorada por git).
- Idempotencia por `upc_code` con upsert; repetir la carga no duplica ni cambia conteos.
- Las filas rechazadas se registran en `warn`.

## Petición equivalente

```bash
npm run db:load
# Resumen en consola y reporte en reports/; repetir el comando deja los mismos conteos
```
