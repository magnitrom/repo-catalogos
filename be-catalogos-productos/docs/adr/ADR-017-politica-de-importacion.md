# ADR-017 · Política de importación del CSV

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** BE · **HU:** HU-01

Precisa ADR-016 (carga con cuarentena) en tres puntos: no se completan ceros en el UPC, un producto
que ya existe no se modifica y cada fila termina en uno de cuatro resultados.

## Enunciado

Se cargan todas las filas del archivo tal como vienen, porque es la fuente oficial del negocio y no
queremos perder ningún registro.

## Decisión

Principio: **no inventar información, no perder registros en silencio y no comprometer la
integridad de la base.** Cada fila termina en exactamente un resultado, con sus motivos:

| Resultado                  | Significa                                                  |
| -------------------------- | ---------------------------------------------------------- |
| Aceptado                   | Entra tal cual                                             |
| Normalizado                | Entra con un cambio de forma (espacios, mayúsculas, fecha) |
| Aceptado con observaciones | Entra, pero hay algo que el negocio debe revisar           |
| Rechazado                  | No entra; el motivo cita la regla incumplida y la línea    |

Precedencia: Rechazado > Aceptado con observaciones > Normalizado > Aceptado.

Reglas por fila: 9 columnas exactas; recorte de espacios; códigos en mayúsculas; UPC de 12 dígitos
sin completar ceros (completar convertiría la fila 103 en duplicado de la 102); subcategoría
obligatoria; categoría vacía se deduce del prefijo de la subcategoría con observación; categoría que
contradice a la subcategoría se rechaza; fechas ISO UTC o `dd/mm/yyyy HH:mm` asumida UTC;
modificación anterior al alta se conserva con observación; descripción vacía se guarda nula con
observación. Entre filas: duplicado exacto y UPC repetido se rechazan citando la primera aparición;
`Id` de origen repetido con UPC distinto entra con observación.

En la base solo se inserta lo que falta. Un producto que ya existe por su UPC no se toca, aunque se
haya editado por la API: el reporte lo marca «ya existente, sin cambios». Uno borrado por la API
vuelve a aparecer, porque el CSV es la fuente oficial. Los usuarios del enunciado se crean solo si
no existen, para no pisar una contraseña restablecida.

## Por qué

Completar o corregir datos dudosos crea registros que el negocio nunca escribió; rechazar todo lo
imperfecto pierde productos válidos (113 tiene todo salvo la categoría, que la subcategoría indica
sin ambigüedad). Distinguir «se corrigió la forma» de «hay algo que revisar» le dice al negocio qué
filas mirar. Actualizar productos existentes en cada carga borraría en silencio las ediciones hechas
desde la aplicación.

## Consecuencias en la API

- Con el CSV entregado (120 filas): 104 aceptadas, 3 normalizadas, 4 con observaciones y 9
  rechazadas; 111 productos, 5 categorías y 17 subcategorías. Una prueba lo verifica.
- Todo se aplica en una transacción: si algo falla no queda nada a medias y el comando sale con 1.
- Repetir la carga devuelve los mismos resultados por fila; los productos pasan a «ya existentes».
- Reporte por fila en `reports/load-<fecha>.json`; rechazadas y observadas también en el log.

## Petición equivalente

```bash
npm run db:load   # primera vez: 111 insertados
npm run db:load   # segunda vez: 0 insertados, 111 ya existentes, sin cambios
```
