# Plan 015 · Diseño de la carga masiva por la web

**Proyecto:** API (`be-catalogos-productos/`) · **Rama:** `feature/carga-masiva`, desde
`feature/cierre-entrega` · **Origen:** solicitud SOL-002 del Front
(`fe-catalogos-productos/docs/ solicitudes/SOL-002-carga-masiva.md`) · **Contrato:** 1.3 → 1.4 ·
**ADR:** 023 (nuevo; deja sin efecto la parte de ADR-012 que dice que la carga no tiene endpoint).

## 1. Intención

El Front ya tiene tres pantallas maquetadas contra SOL-002: histórico de cargas, carga nueva (subir
CSV, mapear columnas, revisar) y resumen con el detalle fila por fila. Hoy la carga solo existe por
consola (`npm run db:load`, ADR-012) y deja un reporte JSON en `reports/`. Se expone por HTTP **la
misma carga**: misma política de importación (ADR-016/017), mismo caso de uso, mismo reporte, con
sesión y permiso.

## 2. Objetivos, no objetivos y anti-objetivos

| Objetivos                                                          | No objetivos                                      | Anti-objetivos (fracaso aunque funcione)                          |
| ------------------------------------------------------------------ | ------------------------------------------------- | ----------------------------------------------------------------- |
| Los seis endpoints de SOL-002 con su forma exacta                  | Cola externa (Redis, BullMQ) o varias instancias  | Una regla de importación distinta entre la consola y la web       |
| La carga por consola también queda en el histórico (`source: cli`) | Editar o borrar productos existentes desde un CSV | Un endpoint de carga sin sesión o sin permiso (trampa 12 del PDF) |
| Avance consultable mientras se procesa                             | Cancelar una carga en curso                       | Una carga fallida que deja filas a medias en la base              |
| Mapeo de columnas y separador `,` o `;`                            | Otros formatos (Excel, JSON)                      | Dos cargas simultáneas que compitan por el mismo UPC              |
| ADR-023, contrato 1.4, README y CHANGELOG                          | Adaptar el Front (lo hace su sesión con el 1.4)   | `domain/` o `application/` importando NestJS, Prisma o HTTP       |

## 3. Enfoques considerados

| Enfoque                                                                                        | Veredicto                                                                                         |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **A. En segundo plano dentro de la API: 202 al recibir, avance en memoria, resultado en base** | **Elegido por la persona.** Sin servicios nuevos; el avance que pide el Front es real.            |
| B. Sincrónico: procesar dentro de la petición y responder 202 con la carga terminada           | Descartado: el avance que consulta el Front nunca se vería; una carga grande retiene la conexión. |
| C. Cola externa (Redis + BullMQ) con un trabajador                                             | Descartado: un servicio y dependencias nuevas para un volumen de miles de filas.                  |

Costo aceptado de A: si la API se reinicia a mitad de una carga, esa carga termina `failed` y no
guarda nada (la transacción no llegó a confirmarse). El avance vive en la memoria de un solo
proceso: con varias instancias haría falta moverlo a la base.

## 4. Lo decidido

### 4.1 Modelo de datos (migración nueva)

- `imports`: `id`, `file_name` (varchar 255), `file_size` (int, bytes), `source` (`cli` | `web`),
  `uploaded_by` (varchar 150, como la auditoría), `started_at`, `finished_at` (null mientras
  procesa), `status` (`processing` | `completed` | `failed`), `total_rows`, `outcomes` (jsonb),
  `products` (jsonb `{ valid, inserted, existing }`), `categories`, `sub_categories`,
  `users_inserted` (jsonb), `rejected_by_reason` (jsonb), `mapping` (jsonb: campo → nombre de
  columna o `null`), `headers` (jsonb), `failure` (text, null).
- `import_rows`: `import_id` (FK con borrado en cascada), `line`, `source_id`, `outcome`, `reasons`
  (jsonb), `original` (jsonb), `normalized` (jsonb, null), `persistence` (null), `severity`
  (smallint, para ordenar por gravedad). Llave `(import_id, line)`; índice `(import_id, outcome)`.
- **Una sola carga en proceso:** índice único parcial `uq_imports_processing` sobre una expresión
  constante `WHERE status = 'processing'` (SQL crudo en la migración; Prisma no lo expresa). Dos
  `POST` simultáneos: el segundo choca con el índice y responde 409. Sin carreras de aplicación.

### 4.2 Permisos

`imports:create` e `imports:read`, exclusivos de admin (se suman a `ADMIN_ONLY_PERMISSIONS`). La
carga inicial ya otorga a admin todos los permisos en cada ejecución; además, la migración inserta
los dos permisos y se los asigna a admin, para que una base ya cargada los tenga sin repetir
`db:load`.

### 4.3 Flujo de `POST /imports`

1. Sesión y `imports:create` (guard global). `multipart/form-data` con `file` y `mapping` (texto
   JSON, opcional). Límite de 5 MB en multer → 413.
2. Validación sincrónica, todo 400 con `details` (nada se guarda si falla):
   - `file` ausente o vacío; no es UTF-8 válido (`TextDecoder` con `fatal: true`); solo encabezado;
     más de 20 000 filas de datos.
   - Separador: `;` si el encabezado tiene más `;` que `,`; si no, `,`.
   - `mapping` no es JSON, trae un campo desconocido, un índice fuera del encabezado o repetido, o
     le falta un obligatorio (`upcCode`, `subCategoryCode`, `dateAdded`, `updatedDate`, `addedBy`,
     `modifiedBy`) → 400 con `details` en `mapping.<campo>`.
   - Sin `mapping`: el encabezado debe ser el de referencia (`Id,UpcDescription,…`), como la
     consola; si no, 400.
   - Ya hay una carga en proceso → 409 «Ya hay una carga en proceso».
3. Inserta la fila de `imports` en `processing` y responde **202** con la ficha (forma de
   `GET /imports`).
4. En segundo plano (sin bloquear la respuesta): evalúa las filas por bloques, cediendo el event
   loop entre bloques y actualizando el avance; persiste productos y filas del reporte en **una**
   transacción; al terminar, `completed` con el resumen. Si algo falla, `failed` con `failure` para
   personas y ninguna fila guardada.

Mapeo → política: cada fila del archivo se reordena al orden canónico de la consola antes de
`evaluateRow`, así la política no cambia. Un campo opcional no mapeado entra vacío: `sourceId` y la
descripción quedan nulos **sin** observación; la categoría se deduce con observación. Una fila con
distinta cantidad de celdas que el encabezado se rechaza con `column_count` como hoy (la cuenta se
compara contra el encabezado del archivo, no contra 9). `original` guarda las celdas tal como
venían; `headers`, el encabezado.

### 4.4 Una sola carga para la consola y la web

`LoadCatalog` recibe la fuente (filas ya en orden canónico, más `original` y `headers`), el registro
de cargas y un observador de avance. La consola sigue escribiendo `reports/load-*.json` (ADR-016) y
ahora además registra la carga con `source: cli` y `uploadedBy: "consola"`. Los roles, permisos y
usuarios de prueba se siembran igual que hoy (idempotente): por la web `usersInserted` sale vacío
salvo en una base sin esos usuarios. Se aclara al Front: son los usuarios de prueba que crea la
carga, no usuarios de auditoría.

### 4.5 Avance y recuperación

- Puerto `ImportProgress` (en memoria, `Map<id, { processedRows, totalRows }>`): lo escribe el caso
  de uso por bloque y lo lee `GET /imports/:id/progress` sin tocar la base mientras dura. Terminada
  la carga, el avance sale de la fila de `imports` (`processedRows = totalRows`).
- Al arrancar la API, toda carga en `processing` pasa a `failed` con «La API se reinició durante la
  carga; no se guardó ninguna fila».

### 4.6 Lecturas

- `GET /imports`: sobre de SOL-001 (`ListQueryDto`); `q` en nombre de archivo, usuario o número de
  carga (solo dígitos → id exacto); `sort` `startedAt` (por defecto, `desc`), `fileName`,
  `uploadedBy`, `totalRows`, `rejected`. Vacío = ausente, como el resto de los listados.
- `GET /imports/:id`: ficha + `categories`, `subCategories`, `usersInserted`, `rejectedByReason`,
  `mapping`, `headers`. 404 «La carga no existe». `:id` con la misma validación que productos.
- `GET /imports/:id/progress`: `{ status, processedRows, totalRows }`.
- `GET /imports/:id/rows`: sobre de SOL-001 + `outcome` (`issues` por defecto = todo menos
  `accepted`, `all` o un `ImportOutcome`); `q` en `source_id` y en las celdas originales
  (`original::text`, con escape de comodines); `sort` `line` (defecto), `sourceId`, `outcome` (por
  `severity`). Cada ítem con la forma de `ReportRow`.
- `GET /imports/:id/report`: `LoadReportData` + `fileName` + `mapping`, armado desde la base, con
  `Content-Disposition: attachment; filename="carga-<id>-reporte.json"`. 409 si está en proceso.

### 4.7 Arquitectura

- Módulo `load` (ya hexagonal) crece: `domain/column-mapping.ts` (validar el mapeo y reordenar una
  fila, sin dependencias, con prueba unitaria), `application/` (puertos `ImportRegistry`,
  `ImportProgress`; casos de uso `StartWebImport`, `ListImports`, `GetImport`, `ListImportRows`,
  `GetImportReport`), `infrastructure/` (Prisma, parser CSV del buffer con detección de separador),
  `interfaces/http/imports.controller.ts` y DTO.
- Textos en `src/common/messages`, enums nuevos (`ImportStatus`, `ImportSource`, `ImportRowsFilter`,
  `ImportSortField`, `ImportRowSortField`) en `src/common/enums`, límites (`ImportLimits`: 5 MB, 20
  000 filas, tamaño de bloque) en `src/common/constants`.
- Dependencia nueva solo de desarrollo: `@types/multer` (multer ya viene con
  `@nestjs/platform-express`).

### 4.8 Pruebas

- **Unitarias:** mapeo (obligatorios, índices repetidos o fuera de rango, reordenado, fila con más o
  menos celdas); detección de separador; `LoadCatalog` con mapeo sobre el CSV real da las mismas
  cifras que la consola (104 / 3 / 4 / 9, 111 productos); avance por bloques; recuperación al
  arrancar.
- **e2e:** `POST` del CSV real sin mapeo → 202 → avance hasta `completed` → resumen con las cifras
  de la consola y `inserted: 0` sobre la base ya cargada; mismo archivo con columnas reordenadas y
  `;` con su mapeo → mismas cifras; 400 por cada validación de 4.3; 413; 409 con una carga en
  proceso; 401 sin sesión y 403 para manager; filas con `outcome=issues` (16), `all` (120) y
  `rejected` (9), `q` y orden por gravedad; reporte con `Content-Disposition`; histórico paginado
  con la carga de la consola (`source: cli`).

### 4.9 Documentación

ADR-023 (carga por la web con sesión y permiso de admin; la consola sigue para la carga inicial);
contrato 1.4 (sección de cargas, permisos nuevos, `multipart`); README (curl de subida y de avance);
CHANGELOG; gobernanza (módulo `load` con `interfaces/http`, tablas nuevas en 4.4, permisos en 4.3);
respuesta a SOL-002 con las diferencias (409 por carga en proceso, `usersInserted`,
`uploadedBy: "consola"`, codificación inválida → 400 en lugar de `failed`).

## 5. Queda a criterio del constructor

Nombres internos dentro de la convención; tamaño del bloque de evaluación; si las filas del reporte
se insertan en lotes con `createMany`; cómo se documenta `multipart` en OpenAPI; textos de los
mensajes no listados; cómo se espera en la e2e a que la carga termine (sondeo con tope de tiempo).

## 6. Lo que resolvió la construcción

- `test:e2e` corre en serie (`--runInBand`): al arrancar, la API marca como fallidas las cargas en
  proceso, y otra suite arrancando en paralelo cortaría la de la prueba de cargas.
- Si la base no responde al arrancar, esa recuperación se registra en el log y la API arranca igual;
  `/health` informa el 503.
- El cierre de la carga en la transacción exige que siga `processing`: si un reinicio ya la marcó
  fallida, la transacción se deshace y no queda nada a medias.
- `:id` numérico pasa a `common/http/route-id.param.ts`; productos y cargas usan la misma regla.
