# FE-001 · Diseño de pantallas y maquetación del Front

- **Fecha:** 2026-12-09
- **Fase:** Diseño y maquetación, en paralelo con la API
- **Proyecto:** Front

Las entradas del Front llevan el prefijo `fe-` para no chocar con la numeración de la API, que se
escribe al mismo tiempo en otra rama. El diseño resultante está en
`planes/fe-001-linea-grafica-y-pantallas.md`; las decisiones, en la sección «Front» de
`decisiones.md`.

## Prompts (literales, en orden)

> Vamos a trabajar en esta sesión en el FE, así que toma el diseño del
> @repo/ia/planes/004-diseno-backend.md toma la HU-01 y empecemos por el flujo formal para el diseño
> de las pantallas, basadas en la gobernanza, tomando como base el patrón atomico y una linea
> gráfica que crearemos,es de vital importancia seguir estos elementos realizando las buenas
> prácticas

> Pantalla de catálogo, categoría a subcategoría a productos, más la pantalla de gestión de
> usuarios, logins y demás, creemos la linea grafica a partir de los elementos que ocupamos, debe de
> ser moderna y orientada al usuario, haz lo mock de diseño

La IA propuso una línea gráfica tomada del pasillo de supermercado (etiqueta de góndola, código de
barras real, un color por categoría) y un mock navegable con encabezado superior. La persona lo
ajustó en cuatro pasos:

> Cambiemos el Header por un Sidebar y agreguemos la secció de usuario al desplear salga cerrar
> sesión y el rol

> AGrga que el sidebar sea colapsable, y que que no sea repetitiva esta parte

> El recuadro blanco quitemolo del sidebar y agreguemos un header con la opción esa opción deplegale
> yun input de busqueda

> El foco cambiemolo aun solo color en lugar de dos

> Aprobado, agrega GET /users con su ADR, crea una copia del repositorio para trabajar en paralelo
> con el BE sin pisarse ni tener incovenientes empezar a maquetar las pantallas, utiliza
> tailwindpara el stilo y no empezar de cero

## Respuesta, resumida

- **Mock aprobado** en `fe-catalogos-productos/docs/design/mockups.html`: login, catálogo en
  columnas, listado, detalle con etiqueta, alta y edición con vista previa, usuarios, y los estados
  de carga, vacío, error y permiso.
- **ADR-018 y contrato 1.1:** `GET /users` con el permiso `users:read`, solo para el administrador.
  El ADR está en la API y copiado en el Front.
- **Maquetación** con Tailwind CSS 4 sobre los tokens del mock. «No empezar de cero» se leyó como
  partir del esqueleto ya generado y del mock aprobado, y usar Tailwind para no escribir CSS a mano.
- **Gobernanza del Front** actualizada: D-03 y D-04 reemplazadas, D-07 a D-12 nuevas, estructura
  atómica en la sección 3.
- **Verificación:** `tsc`, ESLint y `next build` limpios, y capturas reales en 1440 y 375 px con los
  dos roles. La revisión visual encontró dos defectos que se corrigieron (ver `decisiones.md`,
  F-09).
