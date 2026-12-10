# FE-002 · Integración con la API, textos centralizados y hexagonal en el Front

- **Fecha:** 2026-12-09
- **Fase:** Integración del Front con lo que ya publica la API (HU-03)
- **Proyecto:** Front

El plan resultante está en `planes/fe-002-integracion-i18n-hexagonal.md`; las decisiones, en
F-10 a F-14 de `decisiones.md`.

## Prompts (literales, en orden)

> Como entre a las pantallas? Revisa @repo/ para ver lo qe ya va creado y anexarlo al FE

La IA leyó la rama de la API y comprobó cada endpoint contra la API levantada: autenticación con
refresh, `mustChangePassword` y cambio de contraseña, administración de usuarios, roles y permisos.
`/categories` y `/products` todavía no existen en la API. También encontró que su propio ADR-018
(`GET /users` de solo lectura) chocaba con el ADR-018 de la API (RBAC en base), que ya cubre usuarios
y roles con más alcance.

> Haremos un ajuste y una mejora los literales los pasaremos a i18n, para mantener centralizados los
> textos, adicional los elementos comunes y literales a nivel de codigo pasemolos a una carpeta
> comon , adicional par el consumo de servcio manejemos elpatron hexagonal

## Resultado

- `common/`: enums (permisos, roles del sistema, HTTP, parámetros de URL), constantes (rutas de la
  app y de la API, límites, patrones, entorno, tiempos, geometría del código de barras), utilidades
  e i18n con next-intl. Todos los textos de pantalla en `messages/es.json`.
- `core/<módulo>/{domain,application,infrastructure}` para auth, users, roles, catalog y products;
  `core/container.ts` como raíz de composición y `useServices()` para React.
- Pantallas nuevas: cambio de contraseña (obligatorio o voluntario), administración de usuarios y
  de roles. Catálogo y productos siguen con maquetación detrás del mismo puerto.
- Verificado contra la API real: inicio de sesión, listados de usuarios, roles y permisos, y el
  recorrido completo de una cuenta con contraseña temporal hasta entrar al catálogo.
- Se retiró el ADR-018 del Front y la versión 1.1 del contrato que había escrito la IA.
