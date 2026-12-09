# ADR-008 · Errores inesperados sin detalle interno

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE · **HU:** HU-02

## Enunciado

Ante un error inesperado, la respuesta incluye el mensaje técnico completo del error (incluido el
detalle) para que soporte lo identifique rápido.

## Decisión

Hacia el cliente: `{ statusCode: 500, error, message genérico, requestId }`. El detalle completo
(mensaje, stack, consulta) va al log con el mismo `requestId`. En local, `EXPOSE_ERROR_DETAILS=true`
agrega `details` a la respuesta; en cualquier otro entorno está apagado.

## Por qué

El detalle técnico expone rutas internas, consultas y versiones. Soporte lo encuentra en el log por
`requestId`, que sí viaja en la respuesta.

## Consecuencias en la API

- Filtro global en `src/common/`: formato único de error, `requestId` desde el interceptor.
- `EXPOSE_ERROR_DETAILS` validado en la configuración; `false` por defecto.

## Petición equivalente

```bash
curl -i http://localhost:3000/products/abc -H 'Authorization: Bearer <token>'
# 400 con message claro y requestId; un 500 provocado muestra solo message genérico y requestId
```
