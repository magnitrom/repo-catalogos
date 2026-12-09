# ADR-005 · Ningún token viaja en el body

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-02

## Enunciado

En GET el token va en `Authorization: Bearer`; en crear, editar y eliminar va en el body junto con
los demás campos (campo `token`).

## Decisión

Ningún token viaja en el body. El navegador usa la cookie; clientes como curl o Postman usan
`Authorization: Bearer` en todos los métodos.

## Por qué

Mezclar la credencial con los datos del producto la expone en logs de cuerpos y complica la
validación del DTO.

## Consecuencias en la API

- Un solo guard para todos los métodos: cookie o Bearer.
- Los DTO de producto no tienen campo `token`; si llega, `whitelist` lo descarta.

## Petición equivalente

```bash
curl -i -X POST http://localhost:3000/products -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' \
  -d '{"upcDescription":"Prueba","upcCode":"012345678905","categoryCode":"BEB","subCategoryCode":"BEB-AGU"}'
```
