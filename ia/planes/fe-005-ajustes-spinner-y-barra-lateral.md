# Plan FE-005 · Spinner fluido y barra lateral

- **Fecha:** 2026-12-09
- **Proyecto:** Front
- **Estado:** implementado y medido en el navegador

## 1. Spinner: medir antes de tocar

Dos pruebas con Edge sin interfaz:

| Prueba                                                                   | Resultado                                                                                                                            |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Aperturas, cierres y cuadros con el spinner visible en ocho navegaciones | Una apertura por navegación, sin rebotes; cuadros de 17 ms (60 fps).                                                                 |
| Grabación cuadro a cuadro de Catálogo → Productos                        | Sin desenfoque durante la transición de pantalla y desenfoque de golpe al terminar; velo sobre la tabla ya cargada hasta los 600 ms. |

Ni el giro ni los rebotes eran el problema: era el desenfoque y el tiempo de más en pantalla.

## 2. Cambios

- Sin `backdrop-filter`: velo papel al 55 % que solo cambia de opacidad (entra en 180 ms, sale en
  220 ms). Además no hay que repintar un desenfoque de toda la pantalla en cada cuadro.
- `SpinnerDelayMs` 150 → 120 y `SpinnerMinMs` 400 → 300: aparece antes y se va en cuanto llegan los
  datos.
- `SpinnerHideGraceMs` 80: si a una petición le sigue otra (crear un usuario y recargar la lista),
  el spinner no se apaga y se vuelve a encender.

## 3. Barra lateral

- El hover ya existía (`bg-white/5`), pero un 5 % de blanco sobre tinta no se ve. Ahora es un 7 %
  con texto blanco y el icono se adelanta 2 px. La marca amarilla queda solo para el enlace activo,
  que además pinta su icono en amarillo. Una primera versión con una marca tenue en el hover se
  confundía con el activo en la captura y se descartó.
- Al contraer se anima el ancho (256 → 72 px en unos 150 ms) y los textos se funden. Todas las filas
  tienen el mismo relleno, así que el icono no salta de sitio. El texto sigue en el DOM como nombre
  accesible del enlace.
- El botón de contraer pasa al pie de la barra: arriba obligaba a reordenar la cabecera (logo y
  botón en columna) a mitad de la animación. Su flecha gira 180°.
- Contraída, cada enlace muestra su nombre en un tooltip a la derecha (`Tooltip side="right"`) en
  lugar del `title` nativo.
