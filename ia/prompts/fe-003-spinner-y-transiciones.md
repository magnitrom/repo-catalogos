# FE-003 · Spinner central y transiciones

- **Fecha:** 2026-12-09
- **Fase:** Pulido de la interfaz del Front
- **Proyecto:** Front

El plan está en `planes/fe-003-spinner-y-transiciones.md`; las decisiones, en F-15 a F-18 de
`decisiones.md`.

## Prompt (literal)

> Vamos hacer dos cosas, primera agregaremos un spinner central que se vea en todas las pantallas y
> en las petciones, segundo vamos agregar animación en las transiciones entre pantallas y elementos

## Resultado

- Spinner central único, que aparece con cualquier petición (a la API o a los datos de maquetación)
  y mientras carga una ruta o se comprueba la sesión. Espera 150 ms antes de aparecer y se queda al
  menos 400 ms para no destellar. Bloquea los clics mientras está visible y cubre también los
  diálogos abiertos.
- Transición entre pantallas con `<ViewTransition>` de React 19.3: la pantalla que sale se desvanece
  y la que entra aparece subiendo unos píxeles. El marco no se mueve.
- Animación de elementos que responden a una acción: los diálogos (y su fondo), los menús, el aviso
  de éxito, los errores de campo, los avisos y el contenido que reemplaza al esqueleto de carga.
- Con `prefers-reduced-motion` todo se apaga salvo el giro del spinner, que va más lento.
- Verificado en Edge sin interfaz contra la API levantada: el spinner abre y cierra en el login y en
  las cargas de Productos y del detalle, la transición se dispara en cada navegación con enlace
  (también de Productos a un producto), el menú y el diálogo animan y no hay errores en consola.
