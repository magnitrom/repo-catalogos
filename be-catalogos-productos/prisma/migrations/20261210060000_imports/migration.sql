-- Histórico de cargas (diseño 015, ADR-023): consola y web registran cada carga y su detalle.
CREATE TABLE "imports" (
    "id" SERIAL NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_size" INTEGER NOT NULL,
    "source" VARCHAR(10) NOT NULL,
    "uploaded_by" VARCHAR(150) NOT NULL,
    "started_at" TIMESTAMPTZ(0) NOT NULL,
    "finished_at" TIMESTAMPTZ(0),
    "status" VARCHAR(20) NOT NULL,
    "total_rows" INTEGER NOT NULL,
    "outcomes" JSONB NOT NULL,
    "products" JSONB NOT NULL,
    "categories" INTEGER NOT NULL DEFAULT 0,
    "sub_categories" INTEGER NOT NULL DEFAULT 0,
    "users_inserted" JSONB NOT NULL DEFAULT '[]',
    "rejected_by_reason" JSONB NOT NULL DEFAULT '{}',
    "mapping" JSONB NOT NULL,
    "headers" JSONB NOT NULL,
    "failure" TEXT,

    CONSTRAINT "imports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_imports_source" CHECK ("source" IN ('cli', 'web')),
    CONSTRAINT "ck_imports_status" CHECK ("status" IN ('processing', 'completed', 'failed'))
);

CREATE INDEX "ix_imports_started_at" ON "imports"("started_at");

-- Una sola carga en proceso: dos cargas simultáneas competirían por los mismos UPC. La segunda
-- choca con este índice y la API responde 409, sin carreras en la aplicación.
CREATE UNIQUE INDEX "uq_imports_processing" ON "imports"("status") WHERE "status" = 'processing';

CREATE TABLE "import_rows" (
    "import_id" INTEGER NOT NULL,
    "line" INTEGER NOT NULL,
    "source_id" TEXT NOT NULL,
    "outcome" VARCHAR(40) NOT NULL,
    "severity" SMALLINT NOT NULL,
    "reasons" JSONB NOT NULL,
    "original" JSONB NOT NULL,
    "normalized" JSONB,
    "persistence" VARCHAR(20),

    CONSTRAINT "pk_import_rows" PRIMARY KEY ("import_id", "line"),
    CONSTRAINT "fk_import_rows_import_id" FOREIGN KEY ("import_id") REFERENCES "imports"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "ix_import_rows_import_id_outcome" ON "import_rows"("import_id", "outcome");

-- Permisos de la carga, solo para admin. Idempotente: en una base nueva `db:load` los siembra igual.
INSERT INTO "permissions" ("code", "description") VALUES
  ('imports:read', 'Consultar el histórico de cargas y sus reportes'),
  ('imports:create', 'Cargar productos desde un archivo CSV')
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" = 'admin'
  AND p."code" IN ('imports:read', 'imports:create')
ON CONFLICT DO NOTHING;
