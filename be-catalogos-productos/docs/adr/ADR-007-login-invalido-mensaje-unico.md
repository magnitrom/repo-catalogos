# ADR-007 · Un solo mensaje para login inválido

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE · **HU:** HU-03

## Enunciado

Con credenciales inválidas, el 401 indica si el usuario no existe o si la contraseña es incorrecta.

## Decisión

Un solo 401 con `message` «Usuario o contraseña incorrectos» para ambos casos.

## Por qué

Distinguirlos permite averiguar qué usuarios existen.

## Consecuencias en la API

- `Login` lanza un único `InvalidCredentialsError`.
- El intento fallido se registra en `warn` sin la contraseña.

## Petición equivalente

```bash
curl -i -X POST http://localhost:3000/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"nadie@prueba.local","password":"x"}'
curl -i -X POST http://localhost:3000/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"admin@prueba.local","password":"x"}'
# ambos: 401 con el mismo message
```
