# ADR-014 · Auditoría fijada por el servidor

**Fecha:** 2026-12-09 · **Estado:** Reemplazada por ADR-022 · **Proyectos:** Ambos · **HU:** HU-02

## Enunciado

El formulario envía también `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy` para que queden
registrados tal como el usuario los ve en pantalla.

## Decisión

La API fija `dateAdded` y `addedBy` al crear, y `updatedDate` y `modifiedBy` al editar, con el reloj
del servidor (`Clock`) y el usuario del token. Si el Front los envía, se ignoran. El Front los
muestra como solo lectura.

## Por qué

Datos enviados por el cliente se pueden falsificar.

## Consecuencias en la API

- Los DTO de crear y editar no declaran campos de auditoría; `whitelist` los descarta.
- `CreateProduct` y `UpdateProduct` reciben `actor` y usan `Clock`.

## Petición equivalente

```bash
curl -i -X POST http://localhost:3000/products -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' \
  -d '{"upcDescription":"Prueba","upcCode":"012345678905","categoryCode":"BEB","subCategoryCode":"BEB-AGU","addedBy":"falso"}'
# addedBy en la respuesta es el usuario del token
```
