# SOL-002 · Carga masiva de productos por la web

- **Fecha:** 2026-12-09
- **De:** Front · **Para:** API
- **Estado:** propuesta. El Front ya está maquetado contra este contrato con un adaptador de maquetación
  (`core/imports/infrastructure/mock`).

## Por qué

Hoy la carga solo se hace por línea de comandos (ADR-012) y deja un reporte JSON en
`reports/load-<fecha>.json`. El Front tiene tres pantallas:

- `/imports`: el histórico de cargas.
- `/imports/new`: subir un CSV, elegir qué columna llena cada campo y revisar antes de cargar.
- `/imports/:id`: el resumen y el detalle fila por fila.

Para conectarlas hace falta exponer por HTTP lo que la CLI ya hace, con la misma política de
importación (ADR-016/017) y el mismo reporte (`LoadReportData`). Abrir la carga a la web cambia
lo decidido en ADR-012, así que pide un ADR nuevo en la API.

## Endpoints

Todos van con sesión (cookie httpOnly) y devuelven los errores con el formato de siempre.

| Método | Ruta                    | Para qué                                       | Permiso propuesto |
| ------ | ----------------------- | ---------------------------------------------- | ----------------- |
| `POST` | `/imports`              | Subir el archivo con su mapeo; inicia la carga | `imports:create`  |
| `GET`  | `/imports`              | Histórico paginado (SOL-001)                   | `imports:read`    |
| `GET`  | `/imports/:id`          | Resumen de una carga                           | `imports:read`    |
| `GET`  | `/imports/:id/progress` | Avance mientras se procesa (consulta liviana)  | `imports:read`    |
| `GET`  | `/imports/:id/rows`     | Filas del reporte, paginadas y filtradas       | `imports:read`    |
| `GET`  | `/imports/:id/report`   | Reporte completo para descargar (JSON)         | `imports:read`    |

Mientras no existan los permisos `imports:*`, el Front muestra la sección con `products:create`.

### `POST /imports`

`multipart/form-data`:

| Parte     | Tipo | Regla                                                                                       |
| --------- | ---- | ------------------------------------------------------------------------------------------- |
| `file`    | CSV  | UTF-8, separado por `,` o `;`, hasta 5 MB y 20 000 filas. La primera fila es el encabezado. |
| `mapping` | JSON | Campo → índice de columna (desde 0) o `null`. Ver abajo.                                    |

```json
{
  "sourceId": 0,
  "upcDescription": 1,
  "upcCode": 2,
  "categoryCode": 3,
  "subCategoryCode": 4,
  "dateAdded": 5,
  "updatedDate": 6,
  "addedBy": 7,
  "modifiedBy": 8
}
```

- **Obligatorios:** `upcCode`, `subCategoryCode`, `dateAdded`, `updatedDate`, `addedBy` y
  `modifiedBy`.
- **Opcionales**, con respaldo en ADR-017:
  - `sourceId`: solo se informa;
  - `upcDescription`: vacía se guarda como nula;
  - `categoryCode`: si falta, se deduce de la subcategoría.
- Si falta `mapping`, se usa el encabezado de referencia (`Id,UpcDescription,…`), igual que la CLI.
- **Respuesta `202`:** la ficha de la carga (forma de `GET /imports`) con `status: "processing"`.
  La carga sigue en segundo plano; el Front lleva a `/imports/:id`.
- **Errores:**

  | Código | Cuándo                                                                                                                 |
  | ------ | ---------------------------------------------------------------------------------------------------------------------- |
  | `400`  | El archivo no es CSV, está vacío, solo tiene encabezado o el mapeo está incompleto o repite una columna (en `fields`). |
  | `413`  | El archivo supera el tamaño.                                                                                           |
  | `403`  | Falta el permiso.                                                                                                      |

  El Front ya revisa todo eso antes de subir, pero la API decide.

- Una carga que no se puede procesar entera (codificación, la base cae a mitad) termina con
  `status: "failed"`, `failure` con el texto para personas y **ninguna fila guardada**, porque la
  transacción se deshace.

### `GET /imports`

Mismos parámetros y misma respuesta paginada de SOL-001 (`q`, `page`, `pageSize`, `sort`, `order`
→ `{ items, total, page, pageSize }`).

- `q` busca por nombre de archivo, por usuario o por número de carga.
- `sort` acepta `startedAt`, `fileName`, `uploadedBy`, `totalRows` y `rejected`.
- Sin `sort`, el orden es de la más reciente a la más vieja.

Cada elemento:

```json
{
  "id": 12,
  "fileName": "productos.csv",
  "fileSize": 13542,
  "source": "cli",
  "uploadedBy": "admin",
  "startedAt": "2026-12-10T02:19:02Z",
  "finishedAt": "2026-12-10T02:19:05Z",
  "status": "completed",
  "totalRows": 120,
  "outcomes": { "accepted": 104, "normalized": 3, "accepted_with_observations": 4, "rejected": 9 },
  "products": { "valid": 111, "inserted": 0, "existing": 111 },
  "failure": null
}
```

- `source` vale `cli` | `web`. Se pide registrar también las cargas de la CLI, así el histórico
  muestra la inicial.
- `status` vale `processing` | `completed` | `failed`.

### `GET /imports/:id`

La ficha de arriba más lo que ya tiene `LoadSummary`:

```json
{
  "…": "campos de la ficha",
  "categories": 5,
  "subCategories": 17,
  "usersInserted": [],
  "rejectedByReason": { "invalid_upc_code": 3, "duplicate_upc_code": 1 },
  "mapping": { "sourceId": "Id", "upcDescription": "UpcDescription", "categoryCode": null },
  "headers": ["Id", "UpcDescription", "UpcCode", "…"]
}
```

- `mapping` guarda el nombre de la columna usada en cada campo, o `null` si el campo no se usó.
- `headers` es el encabezado del archivo, para mostrar las celdas originales.
- `404` si la carga no existe.

### `GET /imports/:id/progress`

```json
{ "status": "processing", "processedRows": 64, "totalRows": 120 }
```

El Front lo consulta cada ~900 ms mientras `status` es `processing`. Se pide que sea barato: no
debe armar el resumen.

### `GET /imports/:id/rows`

Parámetros de SOL-001 más `outcome`:

| Parámetro | Valores                                                           | Por defecto |
| --------- | ----------------------------------------------------------------- | ----------- |
| `outcome` | `issues` (todo menos `accepted`), `all`, o un `ImportOutcome`     | `issues`    |
| `q`       | busca en `sourceId` y en las celdas originales (UPC, descripción) | —           |
| `sort`    | `line`, `sourceId`, `outcome` (por gravedad)                      | `line`      |

Cada elemento es una fila de `ReportRow`, sin cambios:

```json
{
  "line": 54,
  "sourceId": "107",
  "outcome": "normalized",
  "reasons": [{ "code": "trimmed_spaces", "message": "Se quitaron espacios al borde en: UpcCode" }],
  "original": ["107", "Pan Integral 600g", " 863794026546 ", "PAN", "PAN-MOL", "…"],
  "normalized": { "sourceId": 107, "upcCode": "863794026546", "…": "…" },
  "persistence": "existing"
}
```

### `GET /imports/:id/report`

El mismo JSON que escribe la CLI (`LoadReportData`), más `fileName` y `mapping`, con
`Content-Disposition: attachment; filename="carga-<id>-reporte.json"`.

## Enums que el Front ya espera

Son los de la API, sin cambios:

- `ImportOutcome`: `accepted`, `normalized`, `accepted_with_observations`, `rejected`.
- `ImportReason`: los 18 códigos de `import-reason.enum.ts`. El Front tiene su nombre corto
  traducido y muestra el `message` de la fila tal cual llega.
- `PersistenceStatus`: `inserted`, `existing`.
- Nuevos: `ImportStatus` (`processing`, `completed`, `failed`) e `ImportSource` (`cli`, `web`).

## Compatibilidad

El Front apunta hoy al adaptador de maquetación (`core/container.ts`). Con los endpoints
publicados, basta escribir `HttpImportsGateway` contra el puerto `ImportsGateway`; las pantallas no
cambian. La maquetación imita la política de ADR-016/017: con `data/productos.csv` da el mismo
resultado que la CLI (104 / 3 / 4 / 9).

## Respuesta de la API y ajustes del Front

El diseño de la API (plan 015, contrato 1.4, ADR-023) acepta los seis endpoints con estas
diferencias, ya aplicadas en el Front:

| Tema                  | Diseño de la API                                             | Ajuste del Front                                                    |
| --------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------- |
| Permisos              | `imports:read` e `imports:create`, exclusivos de admin       | Menú, historial y botones de carga usan esos permisos               |
| Cargas simultáneas    | Una sola en proceso; el segundo `POST` responde 409          | La maquetación responde igual; el error se muestra en la revisión   |
| Codificación inválida | 400 al recibir el archivo, no una carga `failed`             | `failed` queda para un reinicio de la API o una falla de la base    |
| `usersInserted`       | Usuarios de prueba que siembra la carga, no los de auditoría | Texto «Usuarios de prueba creados»; vacío salvo en la primera carga |
| Carga por consola     | `source: cli` con `uploadedBy: "consola"`                    | La maquetación siembra así las dos corridas de la CLI               |
| Orden de las filas    | `outcome` ordena por gravedad                                | Sin cambio: la columna ya se llamaba igual                          |

`HttpImportsGateway` está escrito contra el 1.4 y se activa con `NEXT_PUBLIC_IMPORTS_SOURCE=api`.
Verificado contra la rama `feature/carga-masiva` de la API (contrato 1.4) sin cambios en el Front:

- histórico con la carga de consola (`consola`) y la web; subida de `data/productos.csv` con su
  mapeo → 104 / 3 / 4 / 9, 0 nuevos y 111 existentes;
- filtros del detalle (16 con hallazgos, 9 rechazadas, 120 en total), valores de cada fila y
  descarga del reporte (120 filas);
- dos subidas simultáneas: 202 y 409; el gerente no ve el menú y la API le responde 403.

Mientras esa rama no llegue a `main`, el valor por defecto sigue siendo `mock`.
