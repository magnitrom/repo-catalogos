-- Permisos de administración de usuarios y roles (HU-03, diseño 5.12). Solo los recibe admin.
-- Idempotente: en una base nueva `db:load` los siembra igual; en una ya cargada llegan aquí.
INSERT INTO "permissions" ("code", "description") VALUES
  ('users:read', 'Consultar usuarios'),
  ('users:manage', 'Crear usuarios, cambiarles el rol y desactivarlos'),
  ('roles:read', 'Consultar roles y permisos'),
  ('roles:manage', 'Crear, editar y eliminar roles')
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" = 'admin'
  AND p."code" IN ('users:read', 'users:manage', 'roles:read', 'roles:manage')
ON CONFLICT DO NOTHING;
