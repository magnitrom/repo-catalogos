# Plan FE-006 · Carga masiva

- **Fecha:** 2026-12-09
- **Proyecto:** Front
- **Estado:** implementado y recorrido en el navegador

## 1. Punto de partida

La carga solo existe por línea de comandos (ADR-012 de la API) y deja un reporte por fila con la
política de ADR-016/017: aceptada, normalizada, con observaciones o rechazada, y gana la más grave.
Abrirla a la web es una función nueva con permiso propio, así que la API necesita endpoints y un
ADR. El Front se maqueta contra un puerto propio y lo pide en SOL-002.

## 2. Dominio (`core/imports/domain`)

| Archivo            | Qué contiene                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `csv.ts`           | Lector RFC 4180 (comillas, saltos dentro de campos, BOM) y detección de `,` o `;`. No normaliza.      |
| `import-field.ts`  | Los 9 campos del CSV de referencia, cuáles son obligatorios, mapeo propuesto por nombre y sus problemas. |
| `import-file.ts`   | Límites (5 MB, 20 000 filas) y filas con otra cantidad de columnas: lo único que se avisa antes de subir. |
| `import-batch.ts`  | Ficha del histórico, resumen, fila del reporte (`ReportRow` de la API) y reglas de tabla.             |

Obligatorios: `UpcCode`, `SubCategoryCode`, fechas y usuarios de auditoría. Son opcionales los que
la política respalda: `Id` solo se informa, la descripción vacía se guarda nula y la categoría se
deduce de la subcategoría.

## 3. Pantallas

- **Histórico:** el mismo patrón de tablas (búsqueda, orden y paginado en la URL), con la barra de
  resultados y el estado. «Con rechazos» se distingue de «Completada».
- **Nueva carga:** archivo (arrastrar o elegir, con el formato de referencia a la vista) → columnas
  (propuesta por nombre, muestra por campo, aviso de columna repetida, vista previa de las
  primeras filas) → revisar y cargar.
- **Resumen:** barra de avance mientras se procesa (consulta liviana sin el spinner central),
  motivo si falló, y al terminar las cuatro cifras, lo que quedó en la base, los motivos de
  rechazo, las columnas usadas y el detalle filtrable por resultado, con cada fila desplegable para
  comparar el archivo con lo guardado.

## 4. Verificación

Recorrido en Edge sin interfaz: histórico (12 cargas, orden y búsqueda), resumen de la carga real
(104 / 3 / 4 / 9, 16 filas con hallazgos), carga fallida, carga nueva con `data/productos.csv` de
punta a punta, columna repetida que bloquea «Siguiente» y 375 px sin desborde. La maquetación da
con ese archivo el mismo resultado que la CLI. `tsc`, ESLint y `next build` limpios.

## 5. Spinner que comprime (agente)

El agente midió `main`, `clientWidth` y las animaciones cuadro a cuadro. Descartó la view
transition (no escala nada) y el popover. La causa era la barra de desplazamiento: el esqueleto
es corto, el contenido largo, y la barra aparecía a mitad del spinner (15 px menos de ancho). En
Productos, además, un `sr-only` de la última columna escapaba del recorte y abría una barra
horizontal. Corrección: `scrollbar-gutter: stable` y `relative overflow-x-auto` en el contenedor
de la tabla.
