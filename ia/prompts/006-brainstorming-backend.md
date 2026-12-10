# 006 · Brainstorming del backend (HU-01 a HU-04)

- **Fecha:** 2026-12-09
- **Fase:** Diseño, antes de escribir código
- **Proyecto:** API

Sesión de preguntas y respuestas entre la persona y la IA para fijar reglas de negocio y diseño
técnico antes de planificar. Se citan los mensajes de la persona; las propuestas de la IA están
resumidas en `planes/004-diseno-backend.md`.

## Prompts (literales, en orden)

> En esta sección realizaremos el trabajo del BE de la aplicación Antes de arrancar analizaremos la
> 4 HU y haremos un plan de trabajo para extraer los elementos de negocio y la parte técnica para la
> eleboración de los endpoint para ello empezareos por el flujo formal /superpowers:brainstorming

La IA propuso un criterio para las filas dudosas del CSV (103 y 118 rechazadas, 111 con descripción
vacía, 117 rechazada, nombre de categoría igual al código, 108 normalizada). La persona lo cambió:

> Vamos a cambiar la percepción para ello vamos a tener una politica para el manejo de errores donde
> el principio fundamental será no inventar información, ni perder registros silenciosamente y
> muchos menos comprometer la integridad de la base de datos, para eso manejemos la politica de
> importación Aceptado, Rechazado, Aceptado con Observacines y Normalizado, ese será la base para el
> manejo de importación de datos, así el 103 se rechazaria, 111 de acuerdo Se guardaria como null,
> ya que no hay ninguna regla de obligatoriedad en descripción 117 se conservan la fecha original
> para no perder data 108 normalicemos los caracteres, con las categorias maneemolo así nombre igual
> a codigo

La IA aplicó la política a las 120 filas y propuso rechazar la 113 (categoría vacía) por no
inventar. La persona precisó:

> De acuerdo, para este caso en especifico, se deduce que la categoria es el primer elemento de la
> subcategoria pero siempre debe de ser cargada con observaciones

Reglas de productos propuestas por la IA (descripción opcional, PUT completo y PATCH parcial, UPC
editable con unicidad, borrado físico, 404 con el id). Aceptadas:

> De acuerdo, continuemos con la autenticación y roles

La IA propuso token sin estado, rol en el token, sin `/auth/me` ni refresh, y restablecimiento solo
por consola. La persona lo cambió:

> Agreguemos la sección de roles y permisos para utilizar un RBAC, el rol se lee de la base de
> datos, Restablecer contraseña tiene logica de enpoint no solo a nivel de script, agreguemos
> auth/me y refresh

Ante dos formas de refresh (A renovación deslizante, B refresh token rotado en base), con
recomendación B:

> Opción B, continuemos

Ante tres órdenes de construcción (A vertical por HU, B horizontal por capa, C productos primero),
con recomendación A:

> Vamos con A, y dame el contrato para que el equipo de frontend realice la parte del diseño de las
> paginas web

## Qué hizo la IA

1. Analizó las cuatro HU contra el CSV real y planteó solo las preguntas que cambian lo que se
   construye, una por vez.
2. Escribió el contrato de la API para el Front (`be-catalogos-productos/docs/CONTRACT.md`) y el
   diseño del backend (`planes/004-diseno-backend.md`).
3. Pidió a un revisor independiente (subagente) que leyera el diseño como si tuviera que
   planificarlo sin poder preguntar, para detectar huecos antes de pasar al plan.

## Qué se hizo con la respuesta

Ver `decisiones.md`, filas 12 a 17. El diseño queda pendiente de aprobación de la persona.
