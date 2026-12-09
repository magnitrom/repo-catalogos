# CONTEXT.md · Glosario del Catálogo de Productos UPC

Vocabulario compartido por la API (`be-catalogos-productos/`) y el Front
(`fe-catalogos-productos/`). Un término se define aquí y se enlaza desde la demás documentación.

| Término       | Definición                                                                                                                                     | En el código                                   |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| UPC           | Código de producto de 12 dígitos, único en todo el catálogo. Es un                                                                             | `upcCode`; tabla `products.upc_code`;          |
|               | identificador, no un número: puede empezar por cero.                                                                                           | objeto de valor `UpcCode`                      |
| Producto      | Artículo del catálogo: descripción, UPC, subcategoría y auditoría.                                                                             | `Product`; tabla `products`                    |
| Categoría     | Agrupación de primer nivel, identificada por un código (`BEB`, `LAC`…).                                                                        | `Category`; tabla `categories`; `categoryCode` |
| SubCategoría  | Agrupación de segundo nivel que pertenece a una sola categoría                                                                                 | `SubCategory`; tabla `sub_categories`;         |
|               | (`BEB-JUG`). Un producto pertenece a una sola subcategoría.                                                                                    | `subCategoryCode`                              |
| Carga inicial | Proceso que lee `data/productos.csv`, crea categorías, subcategorías,                                                                          | Caso de uso `LoadCatalog`; `npm run db:load`   |
|               | productos y los usuarios de prueba. Puede repetirse sin duplicar.                                                                              | (sin endpoint HTTP, ADR-012)                   |
| Resumen de    | Resultado de la carga: cantidades creadas y filas rechazadas con motivo.                                                                       | `LoadSummary`; reporte en `reports/`           |
| carga         |                                                                                                                                                |                                                |
| admin         | Rol que consulta, crea, edita y elimina productos.                                                                                             | `Role.ADMIN`; usuario `admin@prueba.local`     |
| manager       | Rol que solo consulta (GET). Recibe 403 al escribir.                                                                                           | `Role.MANAGER`; usuario `manager@prueba.local` |
| Auditoría     | Fecha de alta, fecha de última modificación y usuarios que las hicieron.                                                                       | `dateAdded`, `updatedDate`, `addedBy`,         |
|               | Siempre en UTC ISO 8601.                                                                                                                       | `modifiedBy`                                   |
| Token         | JWT HS256 que identifica al usuario y su rol. Lo emite el login, expira a las 8 h y viaja en una cookie httpOnly o en `Authorization: Bearer`. | `access_token` (cookie); `TokenService`        |
| Sesión        | Rol y nombre del usuario guardados en el navegador para la interfaz. No sirven para autenticarse: eso lo hace la cookie.                       | `lib/session/` en el Front                     |
| HU            | Historia de usuario del enunciado. HU-01 a HU-04 obligatorias; HU-E1 a                                                                         | Citada en commits y CHANGELOG                  |
|               | HU-E3 extras.                                                                                                                                  |                                                |
