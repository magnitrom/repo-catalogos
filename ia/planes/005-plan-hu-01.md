# Plan 005 · Implementación de HU-01 (carga inicial)

> Ejecución inline, tarea por tarea, con commit al cerrar cada una.

- **Fecha:** 2026-12-09
- **Proyecto:** API
- **Diseño:** `planes/004-diseno-backend.md` (secciones 5, 6 y 9)
- **Objetivo:** esquema completo en una migración, carga del CSV con la política de importación,
  siembra de RBAC y usuarios, `/health`.
- **Stack:** NestJS 11, Prisma 7.10.1 con `@prisma/adapter-pg`, PostgreSQL 16, `csv-parse` 7,
  `bcrypt` 6, `@nestjs/config` 12, `class-validator`, Jest.

## Restricciones globales

- Gobernanza del backend y ADR 001 a 016. Versiones exactas. `domain/` y `application/` sin
  NestJS, Prisma, CSV ni bcrypt.
- UPC: texto `^\d{12}$`. Fechas `timestamptz` UTC sin milisegundos.
- Nombre de categoría y subcategoría igual al código.
- Contraseñas con bcrypt costo 12. Usuarios del PDF: `admin@prueba.local` / `Admin123!` (admin),
  `manager@prueba.local` / `Manager123!` (manager).
- Permisos: `products:read`, `products:create`, `products:update`, `products:delete`,
  `catalog:read`, `users:reset-password`. Admin todos; manager los `:read`.
- La carga solo inserta: lo que ya existe por clave natural no se toca.

## Foco de revisión (entradas que ninguna tarea prueba por sí sola)

1. CSV con BOM o CRLF: la cabecera debe reconocerse igual → prueba en Tarea 3.
2. Cabecera con columnas en otro orden o faltantes: la carga se detiene con un error claro, sin
   tocar la base → prueba en Tarea 3.
3. Base no disponible al cargar: error claro y código de salida distinto de 0, nada a medias →
   transacción en Tarea 5.
4. Carga repetida: mismos resultados por fila, cero inserciones nuevas → prueba en Tarea 4.
5. Fila con `UpcCode` válido pero subcategoría con formato inválido (`BEB_AGU`) → Rechazado →
   prueba en Tarea 2.

## Archivos

| Archivo                                                         | Responsabilidad                                     |
| --------------------------------------------------------------- | --------------------------------------------------- |
| `prisma/schema.prisma`, `prisma.config.ts`                      | Esquema completo y configuración de Prisma          |
| `prisma/migrations/<ts>_init/migration.sql`                     | Migración inicial con `chk_products_upc_code`       |
| `src/config/env.validation.ts`                                  | Validación de variables al arrancar                 |
| `src/common/application/clock.port.ts`                          | Puerto `Clock`                                      |
| `src/common/infrastructure/system-clock.ts`                     | `SystemClock`                                       |
| `src/common/infrastructure/prisma.service.ts`, `prisma.module.ts` | Cliente Prisma global                             |
| `src/products/domain/upc-code.ts`                               | Objeto de valor `UpcCode`                           |
| `src/auth/domain/rbac.ts`                                       | Roles, permisos y matriz rol → permisos             |
| `src/auth/application/password-hasher.port.ts`                  | Puerto `PasswordHasher`                             |
| `src/auth/infrastructure/bcrypt-password-hasher.ts`             | Adaptador bcrypt                                    |
| `src/load/domain/import-policy.ts`                              | Tipos y `evaluateRow` (reglas 1 a 9)                |
| `src/load/application/*.port.ts`                                | `CatalogSource`, `LoadRepository`, `LoadReport`     |
| `src/load/application/load-catalog.use-case.ts`                 | Orquesta: evalúa, deduplica, persiste, reporta      |
| `src/load/infrastructure/csv-catalog-source.ts`                 | Lee el CSV con `csv-parse`                          |
| `src/load/infrastructure/prisma-load.repository.ts`             | Persistencia en una transacción                     |
| `src/load/infrastructure/json-load-report.ts`                   | Reporte en `reports/`                               |
| `src/load/interfaces/cli/load.main.ts`, `load-cli.module.ts`    | `npm run db:load`                                   |
| `src/health/*`                                                  | `GET /health`                                       |

## Tarea 1 · Configuración, Prisma y migración inicial

- Dependencias: `@nestjs/config`, `class-validator`, `class-transformer`, `prisma`,
  `@prisma/client`, `@prisma/adapter-pg`, `pg`, `@types/pg`.
- `env.validation.ts`: clase `EnvironmentVariables` con `DATABASE_URL`, `PORT`, `JWT_SECRET`,
  `JWT_EXPIRES_IN`, `REFRESH_EXPIRES_IN`, `COOKIE_SECURE`, `CORS_ORIGIN`, `EXPOSE_ERROR_DETAILS`,
  `CSV_PATH`, `LOG_LEVEL`; `validate(config)` lanza con el nombre de cada variable faltante.
- Esquema con las nueve tablas del diseño (sección 5, incluida `sessions`) y nombres de
  restricciones de la gobernanza. Migración con `--create-only` y `CHECK (upc_code ~ '^[0-9]{12}$')`.
- `.env.example`: `JWT_EXPIRES_IN=15m`, `REFRESH_EXPIRES_IN=7d`.
- Prueba: `env.validation.spec.ts` → falta `DATABASE_URL` lanza un error que la nombra.
- Verificación: `npm run db:migrate` aplica la migración; `\d products` muestra el check.
- Commit: `feat(load): esquema Prisma completo y migración inicial (HU-01)`.

## Tarea 2 · Política de importación (dominio)

- `UpcCode.parse(raw: string): UpcCode` lanza `InvalidUpcCodeError`; `value: string`.
- `import-policy.ts`:
  - `enum ImportOutcome { Accepted, Normalized, AcceptedWithObservations, Rejected }` con valores
    `accepted`, `normalized`, `accepted_with_observations`, `rejected`.
  - `interface RawRow { line: number; fields: string[] }`.
  - `interface CatalogRow { sourceId: number | null; upcDescription: string | null; upcCode: string;
    categoryCode: string; subCategoryCode: string; dateAdded: Date; updatedDate: Date;
    addedBy: string; modifiedBy: string }`.
  - `interface RowEvaluation { line: number; sourceId: string; outcome: ImportOutcome;
    reasons: string[]; original: string[]; row: CatalogRow | null }`.
  - `evaluateRow(raw: RawRow): RowEvaluation` aplica las reglas 1 a 9 del diseño. Precedencia:
    Rechazado > Aceptado con observaciones > Normalizado > Aceptado.
- Pruebas en `import-policy.spec.ts`, una por regla, con la fila real del CSV: 1 Aceptado, 107
  Normalizado, 108 Normalizado (`LAC`, `LAC-YOG`), 116 Normalizado (`2026-03-15T10:00:00Z`), 111
  Observaciones (`upcDescription` null), 113 Observaciones (categoría `LIM`), 117 Observaciones
  (fechas intactas), 103, 104, 105, 112, 114, 115 y 118 Rechazado con motivo, `BEB_AGU` Rechazado.
- Commit: `feat(load): política de importación Aceptado, Normalizado, Observaciones y Rechazado (HU-01)`.

## Tarea 3 · Lectura del CSV

- `CatalogSource.read(): Promise<RawRow[]>`. `CsvCatalogSource(path)` con `csv-parse/sync`,
  `relax_column_count`, `bom: true`, `info: true` (número de línea real). Valida la cabecera exacta
  y lanza `InvalidCsvHeaderError` si no coincide.
- Pruebas: el CSV real da 120 filas; la 118 trae 10 campos; un CSV con BOM y CRLF se lee igual;
  una cabecera distinta lanza.
- Commit: `feat(load): lectura del CSV con número de línea y validación de cabecera (HU-01)`.

## Tarea 4 · Caso de uso `LoadCatalog`

- Puertos: `LoadRepository.apply(data: LoadData): Promise<ApplyResult>` con
  `LoadData { categories: string[]; subCategories: { code: string; categoryCode: string }[];
  products: CatalogRow[]; roles; permissions; users: { username; passwordHash; roleCode }[] }` y
  `ApplyResult { insertedUpcCodes: Set<string>; insertedUsers: string[] }`.
  `LoadReport.write(report: LoadReportData): Promise<string>` devuelve la ruta.
- `LoadCatalog.execute(): Promise<LoadSummary>`: evalúa cada fila; detecta duplicado exacto (regla
  10b), UPC repetido en el archivo (regla 10) e Id de origen repetido (regla 11); arma
  `LoadData`; hashea las contraseñas de los usuarios del PDF; aplica; escribe reporte; devuelve
  resumen `{ outcomes: Record<ImportOutcome, number>; categories; subCategories;
  products: { valid; inserted; existing }; rejectedByReason: Record<string, number>; reportPath }`.
- Pruebas con el CSV real y adaptadores en memoria: Aceptado 104, Normalizado 3, Observaciones 4,
  Rechazado 9; 5 categorías; 17 subcategorías; primera ejecución inserta 111; segunda inserta 0 y
  da los mismos `outcomes`.
- Commit: `feat(load): caso de uso LoadCatalog con resumen y deduplicación (HU-01)`.

## Tarea 5 · Adaptadores reales y comando `db:load`

- `PrismaLoadRepository`: todo en `$transaction`; upsert de categorías, subcategorías, roles,
  permisos y `role_permissions`; usuarios solo si no existen; productos con `createMany` de los UPC
  que no existen.
- `JsonLoadReport` en `reports/load-<ISO sin dos puntos>.json`. `BcryptPasswordHasher` (costo 12).
- `load.main.ts` con `NestFactory.createApplicationContext`, imprime el resumen, sale con 1 si falla.
- Script: `"db:load": "nest start --entryFile load/interfaces/cli/load.main"`.
- Verificación: `npm run db:load` dos veces; `select count(*) from products` da 111 ambas veces.
- Commit: `feat(load): comando db:load con persistencia transaccional y reporte (HU-01)`.

## Tarea 6 · `/health`, README y CHANGELOG

- `GET /health` → 200 `{ status: 'ok', api: 'ok', database: 'ok' }`; 503 con `database: 'error'`.
- e2e `test/health.e2e-spec.ts` con la base del compose.
- README: requisitos, levantar BD, migrar, cargar y su resumen, variables. CHANGELOG: Agregado.
- ADR-017 (política de importación).
- Commit: `feat(health): endpoint /health con estado de la base (HU-01)` y
  `docs(be): README y ADR-017 de la carga inicial (HU-01)`.
