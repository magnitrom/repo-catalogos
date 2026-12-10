# Plan FE-007 · Spinner bajo la transición y despliegue

- **Fecha:** 2026-12-09
- **Proyecto:** Front
- **Estado:** implementado; el spinner, medido en el navegador

## 1. Spinner

El agente de FE-006 vio que la transición entre pantallas empieza a los ~25 ms y el spinner se abría
a los ~150 ms, con la transición aún en curso. La transición se pinta por encima de la capa
superior, así que el esqueleto tapaba la píldora y el velo caía de golpe al terminar (~350 ms).

La propuesta del agente era abrir el spinner al terminar la transición. Se modificó: al terminar, se
vuelve a esperar el retardo de 120 ms. Abrirlo justo al terminar habría hecho destellar el spinner
en el caso más común, cuando los datos llegan unos milisegundos después. Detección:

- `document.activeViewTransition` donde exista;
- donde no, `:active-view-transition` cuadro a cuadro;
- sin ninguno de los dos, se comporta como antes.

| Medición (Edge, barras reales)  | Antes                                                  | Después                                                                      |
| ------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Red normal, cuatro navegaciones | Spinner abierto a los ~145 ms, debajo de la transición | No se abre: el esqueleto ya avisa                                            |
| 600 ms de latencia              | —                                                      | Se abre ~125 ms después de la transición, por encima de todo, y queda 300 ms |

## 2. Levantar en local

La primera versión fue una guía de producción (servidor, Nginx, HTTPS); se descartó porque la
persona pedía levantarlo en local. La guía local parte de lo que falla de verdad en una máquina de
desarrollo:

- **Un PostgreSQL de la máquina en el 5432** responde con `P1000` aunque el contenedor esté sano;
  pasó en esta misma máquina. Se explica cómo usar otro puerto en `.env` y en `DATABASE_URL`.
- **`localhost` y `127.0.0.1` son sitios distintos** para la cookie `SameSite=Strict`: abrir el
  Front por IP pierde la sesión.
- **`COOKIE_SECURE=false` y `CORS_ORIGIN` exacto**, sin HTTPS en local.
- **En PowerShell 5.1, `curl` es `Invoke-WebRequest`:** los ejemplos indican `curl.exe`.
- **Las `NEXT_PUBLIC_` se leen al arrancar o al compilar.**
- **El script del Front fija el puerto 3001;** cambiarlo implica `-p` y tocar `CORS_ORIGIN`.
