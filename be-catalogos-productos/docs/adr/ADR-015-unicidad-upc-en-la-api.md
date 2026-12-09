# ADR-015 · Unicidad del UPC garantizada por la API

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-02

## Enunciado

Para avisar rápido, el Front obtiene el listado completo de productos y revisa si el código ya está
antes de enviar el formulario.

## Decisión

La garantía es la restricción única en la base y la API responde 409 «El código UPC ya existe». El
Front muestra ese error en el campo `upcCode`, sin descargar el listado para verificarlo.

## Por qué

La verificación en el Front tiene condición de carrera y cuesta una descarga completa por envío.

## Consecuencias en la API

- `CreateProduct` consulta `ProductRepository.existsByUpcCode` y lanza `DuplicateUpcCodeError`; el
  adaptador traduce la violación de `uq_products_upc_code` al mismo error.

## Petición equivalente

```bash
curl -i -X POST http://localhost:3000/products -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' \
  -d '{"upcDescription":"Dup","upcCode":"778100434956","categoryCode":"LAC","subCategoryCode":"LAC-LEC"}'
# 409
```
