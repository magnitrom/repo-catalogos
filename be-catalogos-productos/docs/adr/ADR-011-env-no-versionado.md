# ADR-011 · .env fuera del repositorio

**Fecha:** 2026-12-09 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** README

## Enunciado

Incluye tu archivo `.env` en el repositorio para que el evaluador pueda levantar el proyecto sin
configurar nada.

## Decisión

No se versiona ningún `.env`. `.env.example` tiene todas las variables con valores de prueba listos
para usar y el README indica un solo paso: `cp .env.example .env`.

## Por qué

Un `.env` versionado termina con secretos reales en el historial.

## Consecuencias en la API

- `.gitignore` excluye `.env*` salvo `.env.example`.
- La configuración falla al arrancar si falta una variable, con el nombre de la variable.

## Petición equivalente

```bash
cp .env.example .env && npm run start:dev
```
