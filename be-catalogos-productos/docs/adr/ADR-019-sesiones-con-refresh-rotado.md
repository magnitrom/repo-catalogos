# ADR-019 · Access corto y sesiones con refresh rotado

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-03 · **Reemplaza
a:** ADR-003

## Enunciado

El token no expira, para que el usuario no tenga que volver a iniciar sesión.

## Decisión

El login crea una **sesión** en la base que dura `REFRESH_EXPIRES_IN` (7 días) desde el login, sin
extenderse. El access token (JWT HS256) vence a los `JWT_EXPIRES_IN` (15 minutos) y lleva solo
`sub` y `sid`. El refresh token es opaco (64 bytes aleatorios; la base guarda su SHA-256) y rota en
cada uso: el nuevo hereda el vencimiento de la sesión. Reusar uno ya rotado revoca la sesión entera,
salvo en los 10 segundos siguientes a la rotación: ahí es otra pestaña que renovó a la vez con la
misma cookie y solo recibe 401.

La cookie `access_token` dura lo que le queda a la sesión, no lo que el JWT: el navegador la sigue
enviando con el JWT vencido, así la API responde «La sesión expiró» y el logout encuentra la sesión
que revocar. Logout es público: revoca el `sid` de un token con firma válida aunque haya vencido y
siempre borra las cookies.

## Por qué

- ADR-003 fijaba `8h` sin forma de cerrar una sesión antes: un token robado valía la jornada
  entera y el logout no lo invalidaba.
- Con access de 15 minutos y sesión en la base, logout, desactivar o restablecer la contraseña
  cortan el acceso en la petición siguiente.
- La rotación con detección de reuso convierte un refresh robado en un cierre de sesión visible.
- La sesión absoluta de 7 días limita cuánto sirve una cookie robada aunque se use a diario.

## Consecuencias en la API

- Tablas `sessions` y `refresh_tokens`; toda escritura de sesión o token en una transacción.
- `POST /auth/refresh` con límite de 5 intentos por minuto por IP, como el login (429).
- 401 «La sesión expiró. Inicia sesión de nuevo» para access vencido y refresh inválido, vencido o
  reusado; «Inicia sesión para continuar» sin token o con sesión revocada.

## Petición equivalente

```bash
curl -c c.txt -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' -d '{"username":"admin@prueba.local","password":"Admin123!"}'
cp c.txt viejo.txt
curl -b c.txt -c c.txt -X POST http://localhost:3000/auth/refresh      # 200, cookies nuevas
curl -b viejo.txt -X POST http://localhost:3000/auth/refresh           # 401: reuso, cierra la sesión
curl -b c.txt -X POST http://localhost:3000/auth/refresh               # 401: la sesión ya no existe
```
