# ADR-018 · Listado de usuarios para el administrador

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE y FE · **HU:** HU-03

Amplía el alcance: el enunciado no pide administrar usuarios desde el Front. Se agrega solo lo
necesario para que un administrador vea quién tiene acceso y restablezca una contraseña desde la
pantalla, sin crear, borrar ni cambiar el rol de nadie.

## Enunciado

El PDF define dos usuarios de prueba (admin y manager) y no incluye una pantalla de usuarios. El
contrato 1.0 ya tenía `POST /auth/users/:username/reset-password`, pero sin forma de saber desde la
interfaz qué usuarios existen.

## Decisión

- Nuevo endpoint `GET /users`, protegido por un permiso nuevo `users:read`. En la base, el permiso
  se asigna al rol `admin`; `manager` no lo tiene.
- Responde la lista de usuarios ordenada por `username`, con rol, permisos efectivos y fecha de
  alta. Nunca incluye el hash de la contraseña ni datos de sesión.
- Sin paginación: el catálogo tiene un puñado de usuarios.
- Sin endpoints de alta, baja ni cambio de rol: siguen fuera de alcance.
- El Front agrega la pantalla `/users`, visible solo si el usuario tiene `users:read`. El botón
  «Restablecer contraseña» aparece solo con `users:reset-password`.

```ts
interface UserSummary {
  id: number;
  username: string;
  role: Role;
  permissions: Permission[];
  createdAt: string; // ISO UTC
}
```

## Por qué

Restablecer una contraseña sin ver los usuarios obliga a conocer el `username` de memoria o a usar
la CLI. Un listado de solo lectura cierra el flujo con el menor alcance posible. Un permiso propio,
en lugar de reutilizar `users:reset-password`, separa ver de modificar: un futuro rol de soporte
podría listar sin poder restablecer, y el RBAC ya está en la base para eso.

## Consecuencias

- API: módulo de usuarios con `GET /users`; la semilla de permisos agrega `users:read` al rol admin.
  403 sin el permiso, 401 sin sesión.
- Contrato: versión 1.1 con el endpoint, el permiso y el esquema `UserSummary`.
- Front: entrada «Usuarios» en la navegación solo para quien tenga `users:read`.
- La contraseña temporal se sigue mostrando una sola vez y no se guarda en el Front.

## Cómo se comprueba

```bash
# Como admin: 200 con la lista
curl -s -b cookies.txt http://localhost:3000/users
# Como manager: 403
curl -s -o /dev/null -w "%{http_code}\n" -b cookies-manager.txt http://localhost:3000/users
```

En el Front: con el manager no aparece «Usuarios» en la navegación y `/users` muestra el aviso de
permiso.
