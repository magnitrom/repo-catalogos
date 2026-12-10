# FE-007 · Spinner bajo la transición y guía de despliegue

- **Fecha:** 2026-12-09
- **Fase:** Pulido del Front y entrega
- **Proyecto:** Front (la guía cubre la aplicación completa)

El plan está en `planes/fe-007-spinner-transicion-y-despliegue.md`; las decisiones, en F-31 y F-32
de `decisiones.md`.

## Prompt (literal)

> Aplica el arreglo del spinner bajo la transición, además agremos los paso para despliegue del
> aplicativo, paso a paso detellado

> El despliegue era levatarlo local, no a nivel prd

## Resultado

- El spinner espera a que termine la transición entre pantallas y vuelve a contar su retardo desde
  ahí. Con la red normal ya no aparece en las navegaciones; con 600 ms de latencia aparece unos 125
  ms después de la transición y por encima de todo.
- `DESPLIEGUE.md` en la raíz. La primera versión era para un servidor de producción; la persona
  aclaró que pedía levantarlo en local, y se reescribió así: requisitos y puertos, base en Docker,
  API (migraciones y carga inicial), Front, recorrido de prueba, modo producción en local, uso
  diario y problemas frecuentes.
