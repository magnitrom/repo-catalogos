# ADR-010 · Eliminar con DELETE

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-02

## Enunciado

`GET /products/:id/delete` elimina un producto (se usa desde un enlace de la tabla).

## Decisión

`DELETE /products/:id`. No existe `GET /products/:id/delete`. En el Front el botón abre la
confirmación y la petición sale por `lib/api`.

## Por qué

Un GET que borra se dispara con prefetch del navegador, rastreadores o un enlace pegado.

## Consecuencias en la API

- `ProductsController.remove` con `@Delete(':id')`. 204 sin cuerpo.

## Petición equivalente

```bash
curl -i -X DELETE http://localhost:3000/products/1 -H 'Authorization: Bearer <token>'
curl -i http://localhost:3000/products/1/delete -H 'Authorization: Bearer <token>'   # 404
```
