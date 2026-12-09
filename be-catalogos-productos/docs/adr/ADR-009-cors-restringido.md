# ADR-009 · CORS restringido al origen del Front

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE · **HU:** HU-03

## Enunciado

La API debe aceptar peticiones desde cualquier origen para no tener problemas de conexión con el
Front.

## Decisión

Solo el origen de `CORS_ORIGIN` (`http://localhost:3001` por defecto), con `credentials: true` para
la cookie.

## Por qué

Abierto a cualquier origen, cualquier sitio podría usar la API desde el navegador de un usuario. La
cookie exige un origen explícito.

## Consecuencias en la API

- `app.enableCors({ origin: CORS_ORIGIN, credentials: true })`.

## Petición equivalente

```bash
curl -i http://localhost:3000/health -H 'Origin: http://evil.local'
# sin Access-Control-Allow-Origin; con Origin: http://localhost:3001 sí lo devuelve
```
