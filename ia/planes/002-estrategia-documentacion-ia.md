# Plan 002 · Estrategia de documentación del uso de IA

- **Fecha:** 2026-12-09
- **Origen:** `prompts/002-documentacion-ia.md`
- **Estado:** Aceptado con ajuste (carpeta `ia/` única en la raíz del repositorio)

## Principio

La carpeta `ia/` no premia usar mucha IA; premia demostrar que la persona controló el proceso: leyó
antes de pedir, revisó lo generado y tomó las decisiones con argumentos.

## Estructura propuesta

- `README.md`: herramientas, forma de trabajo, índice y bitácora cronológica.
- `prompts/`: un archivo por prompt relevante, numerado y fechado, con el texto literal y un resumen
  de la respuesta. Solo los que marcaron una decisión.
- `planes/`: análisis, diseños y planes generados. Son la evidencia de planificación.
- `decisiones.md`: tabla acepté / modifiqué / descarté con el porqué. Es el archivo que más pesa
  para "criterio" y el guion para la defensa oral.
- `extractos/`: fragmentos donde la IA se equivocó y se corrigió. _Descartado tras revisión: un
  primer extracto sobre una interrupción de orden de trabajo no aportaba nada al revisor; las
  correcciones de fondo se registran en `decisiones.md`._

## Rutina por tarea

1. Se guarda el prompt que originó la tarea.
2. Si hubo plan o diseño, se guarda en `planes/`.
3. Se añade la fila de decisión.
4. Todo entra en el mismo commit que el código o en uno inmediato de tipo `docs(ia)`.

El historial de commits y la carpeta `ia/` deben contar la misma historia.

## Qué mostrar para el criterio

- Lectura previa del enunciado: el análisis de trampas del PDF y de las filas defectuosas del CSV
  con fecha anterior al primer commit de código.
- Correcciones concretas a la IA, con el caso que las motivó.
- Rechazos con argumento.
- Honestidad: si una parte la generó la IA casi íntegra, decirlo.

## Cuidados

- Repositorio público: sin correo, empresa ni rutas locales con nombre de usuario.
- Sin transcripciones completas: extractos cortos y resúmenes.
