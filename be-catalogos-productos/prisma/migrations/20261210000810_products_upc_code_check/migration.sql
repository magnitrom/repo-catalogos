-- UPC: texto de exactamente 12 dígitos (ADR-013). Prisma no modela CHECK.
ALTER TABLE "products" ADD CONSTRAINT "chk_products_upc_code" CHECK ("upc_code" ~ '^[0-9]{12}$');
