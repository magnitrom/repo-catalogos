# ADR-022 · La auditoría la fija el servidor y enviarla es 400

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-02 · **Reemplaza
a:** ADR-014

## Enunciado

El formulario envía también `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy` para que queden
registrados tal como el usuario los ve en pantalla.

## Decisión

Se mantiene lo de ADR-014: la API fija `dateAdded` y `addedBy` al crear, y `updatedDate` y
`modifiedBy` al editar, con el reloj del servidor (`Clock`) y el usuario de la sesión. Cambia lo que
pasa si el cliente los envía: ADR-014 decía que se ignoran; la API responde **400** con `details`
en el campo («no es un campo permitido»), como con cualquier campo que el cuerpo no declara.

## Por qué

- Ignorarlos en silencio esconde un error del cliente: el Front creería que guardó una fecha que la
  API descartó.
- El `ValidationPipe` global rechaza todo campo no declarado (`forbidNonWhitelisted`, desde HU-03);
  una excepción solo para la auditoría sería una regla más sin beneficio.
- El contrato con el Front ya decía 400 desde su versión 1.0; ADR-014 quedó desalineado.

## Consecuencias en la API

- Los DTO de crear y editar no declaran campos de auditoría; enviarlos es 400.
- `CreateProduct` y `UpdateProduct` reciben el usuario de la sesión y usan `Clock`.

## Petición equivalente

```bash
curl -i -b c.txt -X POST http://localhost:3000/products -H 'Content-Type: application/json' \
  -d '{"upcCode":"012345678905","categoryCode":"BEB","subCategoryCode":"BEB-AGU","addedBy":"falso"}'
# 400, details: [{ "field": "addedBy", "message": "no es un campo permitido" }]
```
