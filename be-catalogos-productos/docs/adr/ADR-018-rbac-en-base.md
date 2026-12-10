# ADR-018 · Roles y permisos en la base, leídos en cada petición

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE · **HU:** HU-03

## Enunciado

Hay dos roles fijos, admin y manager, y el token lleva el rol del usuario.

## Decisión

Los permisos (`recurso:acción`) y la matriz rol → permisos viven en la base. El token solo lleva el
usuario (`sub`) y la sesión (`sid`); en cada petición la API lee de la base el rol, los permisos, si
el usuario sigue activo y si la sesión sigue vigente, en una sola consulta. Cada endpoint exige un
permiso concreto (`@RequirePermission`), no un rol.

`admin` y `manager` son roles del sistema: no se editan ni se eliminan, y `admin` tiene siempre todo
el catálogo. Un admin puede crear roles propios con cualquier permiso salvo `users:manage`,
`roles:manage` y `users:reset-password`, que son exclusivos de `admin`. Quitar el acceso a alguien es
desactivarlo, no borrarlo.

## Por qué

- Un rol dentro del token sigue valiendo hasta que el token vence: degradar o desactivar a alguien
  tardaría lo que dure el token. Leyéndolo de la base, el cambio aplica en la petición siguiente.
- Permisos por endpoint en lugar de roles: un rol nuevo no exige tocar código.
- Permisos de administración exclusivos de admin: nadie que no sea admin crea admins, cambia roles ni
  restablece la contraseña de un admin.
- Desactivar en vez de borrar: las sesiones y la auditoría de productos siguen teniendo a quién
  referirse.

## Consecuencias en la API

- `SessionGuard` global: sesión válida → contraseña temporal → permiso, en ese orden.
- Módulo `users`: `/permissions`, `/roles` y `/users` (contrato, sección 5.5).
- Ninguna operación deja cero admins activos (409), comprobado en la misma transacción que el
  cambio. Nadie se desactiva ni se cambia el rol a sí mismo (400).
- `db:load` da a `admin` todos los permisos del catálogo en cada ejecución; a los demás roles del
  sistema solo cuando los crea, para no revertir lo editado por la API.
- Una consulta más por petición autenticada (índices por clave primaria).

## Petición equivalente

```bash
# Con la sesión de admin en cookies.txt y el manager con sesión abierta: desactivarlo
curl -b cookies.txt -X PATCH http://localhost:3000/users/manager@prueba.local \
  -H 'Content-Type: application/json' -d '{"active":false}'
# La siguiente petición del manager responde 401, sin esperar a que venza su token
curl -b cookies.txt -X PATCH http://localhost:3000/users/manager@prueba.local \
  -H 'Content-Type: application/json' -d '{"active":true}'   # reactivarlo
```
