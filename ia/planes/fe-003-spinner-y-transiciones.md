# Plan FE-003 · Spinner central y transiciones

- **Fecha:** 2026-12-09
- **Proyecto:** Front
- **Estado:** implementado y verificado en el navegador contra la API

## 1. Spinner: de dónde sale la señal

| Opción                                                 | Problema                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------ |
| Contar en `HttpClient`                                 | Catálogo y productos usan maquetación y no pasan por él: no se vería.    |
| Estado de carga en cada hook                           | Repite la lógica en cada pantalla y se olvida en la siguiente.           |
| **Envolver los adaptadores en la raíz de composición** | Elegida: un `Proxy` cuenta cada método asíncrono de cualquier adaptador. |

`core/shared/application/activity.ts` define un contador sin React (`begin`, `pending`, `subscribe`)
y `trackActivity(adaptador, contador)`. `core/container.ts` envuelve los cinco adaptadores, así que
la API y la maquetación se señalan igual y ningún adaptador lo sabe. Las pantallas de carga
(`loading.tsx` y la comprobación de sesión del marco) suman trabajo mientras están montadas, con
`useHoldActivity`.

## 2. Spinner: cómo se muestra

- `LoadingOverlay` en el layout raíz, suscrito con `useSyncExternalStore`.
- Espera `SpinnerDelayMs` (150 ms): lo que responde antes no muestra nada. Una vez visible se queda
  `SpinnerMinMs` (400 ms) para que no destelle.
- Es un `popover="manual"`: vive en la capa superior del navegador, por encima de un `<dialog>`
  modal abierto. Con un `z-index` quedaría debajo del diálogo al guardar un formulario.
- Bloquea los clics mientras está visible, para evitar envíos dobles. El lector de pantalla lo oye
  por una región `status` aparte, porque el popover oculto no existe para él.

## 3. Transiciones entre pantallas

- `<ViewTransition enter="page-enter" exit="page-exit" default="none">` en `PageTransition`, usado
  desde `template.tsx`. Los layouts persisten entre navegaciones y nunca dispararían `enter` ni
  `exit`; la plantilla se vuelve a montar.
- Una plantilla solo se vuelve a montar cuando cambia su segmento hijo. La de `(app)` no lo hace de
  `/products` a `/products/1` (el hijo es `products` en los dos). La prueba en el navegador lo
  mostró y se añadieron plantillas en `products/` y `products/[id]/`.
- Desvanecer y subir 10 px, sin desplazamiento lateral: las secciones de la barra lateral no tienen
  jerarquía entre sí, y un deslizamiento sugeriría «adelante» y «atrás» donde no los hay.
- El botón Atrás del navegador no anima: Next lo resuelve con `popstate` y React salta la transición
  para conservar el scroll.

## 4. Elementos

| Elemento                                                    | Movimiento                                               |
| ----------------------------------------------------------- | -------------------------------------------------------- |
| Diálogo y su fondo                                          | Transición CSS con `@starting-style` y `allow-discrete`. |
| Menús de acciones y de usuario                              | Aparecen desde la esquina de su botón (`animate-pop`).   |
| Aviso de éxito                                              | Sube al entrar (`animate-toast`).                        |
| Contenido tras el esqueleto, filas nuevas, errores y avisos | `animate-reveal`: aparece y sube 6 px.                   |

Nada se anima como adorno ni al entrar en la página: solo lo que responde a una acción.

## 5. Riesgos y cómo se cubren

| Riesgo                                              | Cobertura                                                                                                                   |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Spinner que parpadea en respuestas rápidas          | Espera de 150 ms y mínimo de 400 ms.                                                                                        |
| Animación retenida (`fill-mode: both`) en cada fila | `backwards`: la opacidad retenida haría de cada fila un contexto de apilamiento y la siguiente taparía el menú de acciones. |
| Movimiento para quien lo tiene desactivado          | `prefers-reduced-motion` anula transiciones, animaciones y view transitions; el spinner gira más lento.                     |
| Clics perdidos durante una view transition          | `::view-transition { pointer-events: none }`.                                                                               |

## 6. Pendiente

- Los diálogos que la pantalla desmonta al cerrar (cambio de rol, alta de usuario) se van sin
  animación de salida: para eso tendrían que seguir montados con `open={false}`.
