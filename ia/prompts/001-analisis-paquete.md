# 001 · Análisis del paquete del candidato

- **Fecha:** 2026-12-09
- **Fase:** Antes de escribir código

## Prompt (literal)

> Vamos a realizar una prueba técnica lee la información que se encuentra en @paquete_candidato/ y
> dame un resumen y analisis

## Contexto que tenía la IA

La carpeta `paquete_candidato/` con el PDF del enunciado, `data/productos.csv`,
`docker-compose.yml`, `.env.example` y `README.md`.

## Qué hizo la IA

1. Leyó el README, el docker-compose, el `.env.example` y el PDF completo (11 páginas).
2. Analizó el CSV con un script desechable: conteo de filas, duplicados de Id y de UPC, formato de
   UPC, fechas, coherencia categoría/subcategoría, campos vacíos, comillas y comas sin escapar,
   codificación.
3. Entregó un resumen de requisitos, una lista de instrucciones del enunciado que considera trampas
   deliberadas, una tabla con las 20 filas defectuosas del CSV y una recomendación de enfoque.

El resultado completo está en `planes/001-analisis-paquete.md`.

## Qué se hizo con la respuesta

- Se aceptó el análisis como punto de partida del proyecto.
- Las decisiones técnicas que propone (UPC como texto, carga con cuarentena, cumplir el contrato de
  la API tal cual) quedan **pendientes** hasta su tarea correspondiente y se registrarán en
  `decisiones.md`.
