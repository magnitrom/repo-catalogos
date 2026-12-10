# ADR-010 · Eliminar con DELETE

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-02

## Enunciado

`GET /products/:id/delete` elimina un producto (se usa desde un enlace de la tabla).

## Decisión

`DELETE /products/:id`. No existe `GET /products/:id/delete`. En el Front el botón abre la
confirmación y la petición sale por `lib/api`.

## Por qué

Un GET que borra se dispara con prefetch del navegador, rastreadores o un enlace pegado.

## Consecuencias en el Front

- `ConfirmDialog` antes de llamar a `deleteProduct` en `lib/api/products.ts`. No hay `<a>` que
  borre.

## Cómo se comprueba

El botón «Eliminar» de la tabla abre un diálogo; al confirmar, la fila desaparece.
