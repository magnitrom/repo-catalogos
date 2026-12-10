# Uso de inteligencia artificial en esta prueba

Esta carpeta documenta cómo se usó la IA durante la prueba técnica _Catálogo de Productos UPC_: qué
se le pidió, qué devolvió, qué se aceptó, qué se modificó y qué se descartó, y por qué.

## Herramientas

| Herramienta                                                                          | Uso                                                                                                                                  |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Claude Code (Anthropic), modelo Claude Fable 5.1, ejecutado dentro del editor Cursor | Análisis del enunciado y del archivo de datos, propuestas de diseño, generación de código bajo revisión, redacción de documentación. |

No se usaron otras herramientas de IA.

## Forma de trabajo

1. **Primero se lee, después se pide código.** La primera interacción fue un análisis completo del
   paquete (PDF, CSV, docker-compose, variables de entorno) antes de escribir una sola línea.
2. **La IA propone, la persona decide.** Toda propuesta de diseño o de código se revisa antes de
   entrar al repositorio. Las decisiones quedan en `decisiones.md` con su motivo.
3. **Registro por tarea.** Cada tarea cierra con su prompt en `prompts/`, su plan en `planes/`
   cuando lo hay y su fila en `decisiones.md`. Se escribe sobre la marcha, no al final.
4. **Sin transcripciones.** No se vuelcan conversaciones completas; lo relevante de cada intercambio
   queda resumido en el prompt correspondiente y en la tabla de decisiones.

## Estructura

```
ia/
  README.md        # este archivo: herramientas, forma de trabajo, bitácora
  prompts/         # un archivo por prompt relevante, numerado y fechado
  planes/          # análisis, diseños y planes generados
  decisiones.md    # qué se aceptó, modificó o descartó de la IA, y por qué
```

## Bitácora

| Fecha      | Entrada                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Archivos                                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | Lectura y análisis del paquete del candidato: requisitos, trampas del enunciado y defectos del CSV                                                                                                                                                                                                                                                                                                                                                         | `prompts/001-analisis-paquete.md`, `planes/001-analisis-paquete.md`                                               |
| 2026-12-09 | Definición de cómo documentar el uso de IA                                                                                                                                                                                                                                                                                                                                                                                                                 | `prompts/002-documentacion-ia.md`, `planes/002-estrategia-documentacion-ia.md`                                    |
| 2026-12-09 | Gobernanza de la API y del Front, CHANGELOG, AGENTS.md y CONTEXT.md; tabla de conflictos del enunciado con prácticas seguras                                                                                                                                                                                                                                                                                                                               | `prompts/003-gobernanza.md`, `planes/003-conflictos-enunciado.md`                                                 |
| 2026-12-09 | Decisión de la persona sobre los 16 conflictos (práctica segura en todos); 25 ADR, sección 8 de las gobernanzas, tablas «Diferencias con el enunciado», CHANGELOG                                                                                                                                                                                                                                                                                          | `prompts/004-decisiones-conflictos.md`                                                                            |
| 2026-12-09 | Commits de la documentación, raíz del repositorio (README, compose, CSV, env) y estructura inicial de la API y del Front                                                                                                                                                                                                                                                                                                                                   | `prompts/005-commits-raiz-y-estructura.md`                                                                        |
| 2026-12-09 | Brainstorming del backend: política de importación, reglas de productos, RBAC en base, refresh con rotación, orden de construcción; contrato de la API para el Front y diseño del backend                                                                                                                                                                                                                                                                  | `prompts/006-brainstorming-backend.md`, `planes/004-diseno-backend.md`, `be-catalogos-productos/docs/CONTRACT.md` |
| 2026-12-09 | HU-01 implementada: esquema y migraciones, política de importación, lectura del CSV, caso de uso de carga, `npm run db:load`, `/health`, ADR-017                                                                                                                                                                                                                                                                                                           | `planes/005-plan-hu-01.md`                                                                                        |
| 2026-12-09 | Literales del backend centralizados en `src/common/{enums,constants,messages}` y convención en la gobernanza                                                                                                                                                                                                                                                                                                                                               | `be-catalogos-productos/docs/GOVERNANCE.md`                                                                       |
| 2026-12-09 | Brainstorming de HU-03: contraseña temporal con cambio obligatorio, guards propios, cookie de access con vida de sesión, sesión absoluta de 7 días; revisión del diseño por un agente constructor                                                                                                                                                                                                                                                          | `planes/006-diseno-hu-03.md`                                                                                      |
| 2026-12-09 | Plan de HU-03 y ampliación con administración de usuarios y roles (desactivar en vez de borrar, permisos de administración exclusivos de admin), revisada por un agente constructor                                                                                                                                                                                                                                                                        | `planes/006-diseno-hu-03.md`, `planes/007-plan-hu-03.md`                                                          |
| 2026-12-09 | HU-03 implementada en cinco tareas con TDD: formato único de error, requestId, validación, CORS y OpenAPI; casos de uso de login, sesiones y contraseñas; endpoints, guard global, cookies y consola de restablecimiento; módulo `users`; ADR-018 a 020 y contrato 1.1. Revisión final de la rama por un agente: tres hallazgos importantes corregidos con pruebas (renovación desde dos pestañas, 400 por rol inexistente, flujo de recarga del contrato) | `planes/007-plan-hu-03.md`, `be-catalogos-productos/docs/adr/`, `be-catalogos-productos/docs/CONTRACT.md`         |
| 2026-12-09 | Front: línea gráfica y mock aprobados, ADR-018 (`GET /users`), maquetación con Tailwind sobre datos de maquetación y revisión visual en escritorio y móvil                                                                                                                                                                                                                                                                                                 | `prompts/fe-001-diseno-y-maquetacion.md`, `planes/fe-001-linea-grafica-y-pantallas.md`                            |
| 2026-12-09 | Front: integración con la API (auth con refresh, cambio de contraseña, usuarios y roles), textos en i18n, carpeta `common/` y hexagonal en `core/`; ADR-018 del Front retirado                                                                                                                                                                                                                                                                             | `prompts/fe-002-integracion-i18n-hexagonal.md`, `planes/fe-002-integracion-i18n-hexagonal.md`                     |

El repositorio contiene la API (`be-catalogos-productos/`, NestJS) y el Front
(`fe-catalogos-productos/`, Next.js). Esta carpeta `ia/` es única y vive en la raíz; cada entrada
indica en su encabezado a qué parte pertenece cuando aplica.
