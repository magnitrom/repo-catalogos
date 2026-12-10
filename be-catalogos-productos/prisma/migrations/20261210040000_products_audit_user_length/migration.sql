-- added_by y modified_by guardan el usuario completo (ADR-014); POST /users admite hasta 150.
-- Ampliar un VARCHAR no reescribe datos ni pierde información.
ALTER TABLE "products" ALTER COLUMN "added_by" TYPE VARCHAR(150);
ALTER TABLE "products" ALTER COLUMN "modified_by" TYPE VARCHAR(150);
