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

## Consecuencias en el Front

- `ProductForm` muestra la auditoría deshabilitada en edición y no la incluye en el envío.

## Cómo se comprueba

En el detalle y en edición, fecha de alta, modificación y usuarios aparecen como solo lectura.
