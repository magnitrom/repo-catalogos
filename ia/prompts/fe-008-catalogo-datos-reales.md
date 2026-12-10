# FE-008 · Catálogo con datos de la base y nuevo diseño

- **Fecha:** 2026-12-09
- **Fase:** Pulido del Front
- **Proyecto:** Front

El plan está en `planes/fe-008-catalogo-datos-reales.md`; las decisiones, de F-33 a F-36 de
`decisiones.md`.

## Prompt (literal)

> NO está la parte de migración ni toma de datos de la base de datos adicional mejoremos este diseño

La persona adjuntó una captura del catálogo en tres columnas: categorías con solo el código, y
subcategorías y productos vacíos hasta elegir.

## Resultado

- El catálogo lee la base. Los endpoints existían en las ramas de la API pendientes de PR; la copia
  de la API que corría era anterior. El Front se adaptó al contrato 1.3 (`productCount` y
  `GET /products` paginado con filtros).
- Nuevo diseño: categorías con su parte del catálogo, la primera abierta por defecto, subcategorías
  como pestañas con conteo, lista con filtro y una franja de origen de los datos con la última carga
  masiva y acceso a cargar.
