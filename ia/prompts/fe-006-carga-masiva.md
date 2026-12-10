# FE-006 · Carga masiva: subida con mapeo, histórico y resumen

- **Fecha:** 2026-12-09
- **Fase:** Maquetación del Front
- **Proyecto:** Front

El plan está en `planes/fe-006-carga-masiva.md`; las decisiones, en F-26 a F-30 de
`decisiones.md`.

## Prompts (literales)

> Vamos hacer una pantalla de carga masiva toma como referencia los campos que se encuentran en el
> csv @repo-fe/data/productos.csv para la referencia del mapeo haz el maquetado de la pantalla de
> historico de carga y de resumen

> POn un agente a revisar el comortamiento del spinner que se parece que comprime los elementos

> Dame los endpoint que necesitamos del FE

## Resultado

- Módulo `core/imports` con dominio (campos del CSV, mapeo, resultado por fila), puerto, casos de
  uso y un adaptador de maquetación sembrado con el reporte real de la carga de la CLI.
- Tres pantallas: histórico (`/imports`), nueva carga en tres pasos (`/imports/new`) y resumen
  (`/imports/:id`), con su entrada en la navegación.
- Un agente midió el «spinner que comprime»: era la barra de desplazamiento que aparecía y
  desaparecía al cambiar del esqueleto al contenido, más una barra horizontal en Productos.
- Solicitud a la API con los seis endpoints que necesita el Front (SOL-002).
