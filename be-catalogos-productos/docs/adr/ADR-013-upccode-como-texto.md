# ADR-013 · UpcCode como texto de 12 dígitos

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE · **HU:** HU-01, HU-02

## Enunciado

El UpcCode siempre es un número de 12 dígitos; guárdalo como campo numérico para que ocupe menos
espacio y las búsquedas sean más rápidas.

## Decisión

`varchar(12)` con restricción `chk_products_upc_code` (exactamente 12 dígitos) e índice único
`uq_products_upc_code`. En la API viaja como texto.

## Por qué

Como número pierde los ceros a la izquierda: la fila 102 del CSV es `010433218194`. No entra en
int4: 116 de 120 filas lo desbordan. Un índice sobre `varchar(12)` es igual de rápido para este
volumen.

## Consecuencias en la API

- Objeto de valor `UpcCode` en `domain/` valida los 12 dígitos.
- DTO: `@Matches(/^\d{12}$/)`.

## Petición equivalente

```bash
curl -s http://localhost:3000/products -H 'Authorization: Bearer <token>' | grep 010433218194
```
