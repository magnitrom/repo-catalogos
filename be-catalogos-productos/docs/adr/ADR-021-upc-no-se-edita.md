# ADR-021 · El UPC no se edita

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-02

## Enunciado

El formulario de edición permite cambiar todos los campos del producto, incluido el código UPC.

## Decisión

El UPC queda fijo desde el alta, para todos los productos. En `PUT` y `PATCH /products/:id`,
`upcCode` se acepta solo si es igual al actual tras quitar espacios, para que el Front pueda reenviar
el formulario completo; distinto → 400 `UPC_CODE_IMMUTABLE` «El código UPC no se puede modificar;
elimina el producto y créalo de nuevo», con `details` en `upcCode`. Corregir un UPC mal escrito es
eliminar el producto y crearlo de nuevo.

## Por qué

- El UPC es la identidad del producto: su código de barras.
- La carga inicial (`db:load`) reconoce los productos por su UPC. Si se editara el UPC de un
  producto del CSV, el siguiente `db:load` volvería a insertar el original y habría dos productos.
- Fijarlo solo para los productos del CSV daría dos reglas para el mismo campo. Una sola regla para
  todos es más simple de explicar y de probar.

## Consecuencias en la API

- `UpdateProduct` compara el UPC recibido con el actual antes de validar categoría y subcategoría.
  Si otro producto ya tiene el UPC enviado, igual gana el 400: el UPC no se edita.
- El 409 «El código UPC ya existe» (ADR-015) solo puede ocurrir en `POST /products`.
- Costo: al recrear un producto se pierden su fecha y su usuario de alta.

## Petición equivalente

```bash
curl -i -b c.txt -X PATCH http://localhost:3000/products/1 \
  -H 'Content-Type: application/json' -d '{"upcCode":"731135748917"}'
# 400 «El código UPC no se puede modificar; elimina el producto y créalo de nuevo»
```
