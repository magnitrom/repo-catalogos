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

## Consecuencias en el Front

- `lib/api` nunca añade `token` al body.

## Cómo se comprueba

En la pestaña Red, el body de crear o editar solo lleva campos del producto.
