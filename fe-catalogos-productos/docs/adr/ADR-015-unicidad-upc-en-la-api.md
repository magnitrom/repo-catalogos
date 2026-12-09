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

## Consecuencias en el Front

- `lib/api` traduce el 409 a un error de campo; `ProductForm` lo pinta bajo `upcCode`.

## Cómo se comprueba

Crear un producto con un UPC existente: el mensaje aparece bajo el campo, sin recargar el listado.
