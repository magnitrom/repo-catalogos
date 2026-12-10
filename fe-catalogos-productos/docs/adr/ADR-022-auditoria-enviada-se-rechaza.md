# ADR-022 · La auditoría la fija el servidor y enviarla es 400

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-02 · **Reemplaza
a:** ADR-014

## Enunciado

El formulario envía también `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy` para que queden
registrados tal como el usuario los ve en pantalla.

## Decisión

La API fija la auditoría con su reloj y el usuario de la sesión. Si el cliente envía alguno de los
cuatro campos, responde 400 con `details` en ese campo (ADR-014 decía que se ignoraban).

## Por qué

Ignorarlos en silencio escondería un error: el Front creería guardada una fecha que la API descartó.

## Consecuencias en el Front

- `ProductForm` muestra la auditoría de solo lectura y nunca la incluye en el envío.

## Cómo se comprueba

En el detalle y en edición, fecha de alta, modificación y usuarios aparecen como solo lectura, y
guardar no envía esos campos (pestaña de red del navegador).
