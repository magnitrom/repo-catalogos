# ADR-021 · El UPC no se edita

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-02

## Enunciado

El formulario de edición permite cambiar todos los campos del producto, incluido el código UPC.

## Decisión

El UPC queda fijo desde el alta, para todos los productos. La API acepta `upcCode` en `PUT` y
`PATCH` solo si es igual al actual; distinto → 400 `UPC_CODE_IMMUTABLE` con `details` en `upcCode`.
Corregir un UPC mal escrito es eliminar el producto y crearlo de nuevo.

## Por qué

El UPC es la identidad del producto (su código de barras) y la carga inicial reconoce los productos
por él: editarlo haría que el siguiente `db:load` duplicara un producto del CSV.

## Consecuencias en el Front

- En el formulario de edición, el UPC se muestra de solo lectura, con una nota: para corregirlo hay
  que eliminar el producto y crearlo de nuevo.
- El Front puede reenviar el formulario completo con el mismo UPC; si la API responde 400 en
  `upcCode`, el error se muestra en ese campo.
- El 409 «El código UPC ya existe» solo aparece en el alta.

## Cómo se comprueba

Editar un producto: el campo UPC no se puede cambiar y guardar el resto de los campos funciona.
