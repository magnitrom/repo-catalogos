# Plan 012 · Diseño del cierre de entrega de la API

**Proyecto:** API (`be-catalogos-productos/`) y README raíz · **Rama:** `feature/cierre-entrega`,
desde `feature/listados-paginados` · **Contrato:** 1.3 (sin cambio de versión; se precisa 5.6).

## 1. Intención

Las cuatro historias de la API están completas. Antes de la entrega, quitar lo que un evaluador
puede encontrar al probar con curl o al seguir el README: un 500 con una entrada rara, un mensaje
repetido, un parámetro vacío que responde 400, un paso del README que no funciona tal como está
escrito.

## 2. Objetivos, no objetivos y anti-objetivos

| Objetivos                                                    | No objetivos                                  | Anti-objetivos                                    |
| ------------------------------------------------------------ | --------------------------------------------- | ------------------------------------------------- |
| Carácter nulo (`\u0000`) en cualquier texto de entrada → 400 | Respuestas de error documentadas en OpenAPI   | Un 500 provocado por una entrada del cliente      |
| `details` sin entradas repetidas                             | La API en el compose (diseño propio, después) | Cambiar la semántica de `upcDescription` vacía    |
| Parámetro de listado vacío = ausente, documentado            | El Front                                      | Un README cuyos pasos fallen desde un clon limpio |
| Búsqueda sin tildes independiente del locale de la base      | Prueba forzada de la carrera del UPC (P2002)  | Tocar la base de desarrollo durante el ensayo     |
| README, CHANGELOG y contrato al día; ensayo desde cero       |                                               |                                                   |

## 3. Enfoques considerados

| Tema            | Opciones                                                                                                                                      | Elegida                                                                                           |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Carácter nulo   | A validador en cada DTO · B traducir el error 22021 de PostgreSQL a 400 · C el pipe global revisa cuerpo, query y parámetros antes de validar | **C**: una sola regla, nombra el campo; B no sabe qué campo era y A se olvida en el DTO siguiente |
| Parámetro vacío | A vacío = ausente en todos los parámetros de listado · B 400 salvo en los filtros                                                             | **A** (aprobada por la persona): el «Todos» de un formulario manda el parámetro vacío             |

## 4. Lo decidido

- **Carácter nulo:** el pipe global de validación recorre el valor de `body`, `query` y `param`
  (textos, listas y objetos anidados) y, si un texto contiene `\u0000`, responde 400 con `details`
  en la ruta del campo y el mensaje «contiene un carácter no permitido». PostgreSQL no admite ese
  carácter en `text`; hoy llega a la base y responde 500.
- **`details`:** sin pares `{ field, message }` repetidos (hoy `page=abc` da tres iguales: `IsInt`,
  `Min` y `Max` comparten mensaje).
- **Vacío = ausente** en `page`, `pageSize`, `q`, `sort`, `order`, `categoryCode`,
  `subCategoryCode`, `role` y `active`: se aplica el valor por defecto o no se filtra. Solo espacios
  cuenta como vacío. Sin cambio en los cuerpos: `upcDescription: ""` sigue guardándose `null`.
- **Búsqueda:** `lower(unaccent(x))` en ambos lados: con la base en locale C, `lower('Ú')` no cambia
  y «AZÚCAR» dejaría de encontrar «Azúcar».
- **Documentación:** el ejemplo de alta del README usa un UPC fuera del prefijo de las e2e
  (`0999990`, que las pruebas borran); «Estado» del README raíz; CHANGELOG; contrato 5.6 con la
  regla de vacíos y 4 con el carácter nulo.
- **Orden interno** (menores de la revisión de listados): `escapeLike` sin expresión regular con
  bandera `g` fuera de `constants`; `page.ts` importa por el índice de `enums`; el doble de usuarios
  devuelve el sobre exacto; e2e de usuarios con `q=\`.
- **Ensayo desde cero:** clon local de la rama en una carpeta temporal, compose con otro nombre de
  proyecto y otro puerto, y los pasos del README raíz al pie de la letra (base, migraciones, carga,
  API, curl de `/health`, login y `/products`). Lo que falle se corrige en el README o en el código.

## 5. Queda a criterio del constructor

Nombre del pipe y de la transformación de vacíos; dónde vive el recorrido del valor; redacción del
CHANGELOG.
