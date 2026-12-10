# FE-005 · Spinner fluido y barra lateral con hover y animación

- **Fecha:** 2026-12-09
- **Fase:** Pulido de la interfaz del Front
- **Proyecto:** Front

El plan está en `planes/fe-005-ajustes-spinner-y-barra-lateral.md`; las decisiones, en F-23 a F-25
de `decisiones.md`.

## Prompt (literal)

> Revisa el comportamiento del spinner que no es fluido y el sidebar no tiene hover ni animacio´n

## Resultado

- Se midió antes de cambiar nada: el spinner no rebota y gira a 60 fps. La grabación cuadro a cuadro
  mostró la causa real: el `backdrop-filter` no se aplica dentro de la captura de la transición de
  pantalla y aparecía de golpe al terminarla, y el mínimo de 400 ms dejaba el velo sobre una tabla
  que ya había llegado.
- Velo sin desenfoque que solo se funde; espera de 120 ms, mínimo de 300 ms y margen de 80 ms antes
  de ocultarlo.
- Barra lateral con hover visible y distinto del activo, ancho animado al contraer, textos que se
  funden, iconos fijos, tooltips cuando está contraída y el botón de contraer al pie.
