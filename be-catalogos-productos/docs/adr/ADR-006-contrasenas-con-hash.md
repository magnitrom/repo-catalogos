# ADR-006 · Contraseñas con hash bcrypt

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE · **HU:** HU-01, HU-03

## Enunciado

Soporte necesita poder consultar la contraseña de un usuario cuando la olvide, así que debe poder
leerse desde la base de datos.

## Decisión

Hash con bcrypt (costo 12). Soporte no lee contraseñas: las restablece con
`npm run user:reset-password -- <usuario>`, que genera una temporal y la muestra una sola vez.

## Por qué

Una contraseña legible desde la base se filtra completa con cualquier fuga. El restablecimiento
cubre la necesidad de soporte sin exponerla.

## Consecuencias en la API

- `PasswordHasher` con adaptador `BcryptPasswordHasher`.
- La carga inicial guarda los dos usuarios del PDF con hash.
- Comando `user:reset-password` en `src/auth/interfaces/cli/`. Un restablecimiento desde la interfaz
  queda fuera del alcance (el PDF excluye la administración de usuarios).

## Petición equivalente

```bash
npm run user:reset-password -- manager@prueba.local
# imprime la contraseña temporal; luego:
docker exec -it prueba-upc-db psql -U prueba -d productos_upc -c 'select username, password_hash from users'
```
