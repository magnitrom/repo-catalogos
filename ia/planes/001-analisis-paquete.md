# Plan 001 · Análisis del paquete del candidato

- **Fecha:** 2026-12-09
- **Origen:** `prompts/001-analisis-paquete.md`
- **Estado:** Aceptado como punto de partida. Las decisiones técnicas se toman en cada tarea y se
  registran en `decisiones.md`.

Este análisis se produjo antes de escribir código y es común a la API y al Front.

## 1. Qué pide la prueba

**Objetivo.** Aplicación full-stack que cargue un CSV de productos a PostgreSQL, exponga una API
para gestionarlos y un Front donde usuarios autenticados los consulten y administren. Stack
obligatorio: NestJS, Next.js y PostgreSQL con el docker-compose entregado. ORM libre, TypeScript
recomendado.

**Entrega.** Repositorio público antes de las 10:00 p. m. (hora de El Salvador) del día de la
prueba. Después, defensa técnica de 30 a 45 minutos con un cambio en vivo sobre el código.

**Historias obligatorias.**

- HU-01: modelo Categoría → SubCategoría → Producto, migraciones reproducibles, carga inicial
  idempotente con resumen de conteos; crea los usuarios admin y manager.
- HU-02: CRUD de productos en API y Front, validación de obligatorios (400), 404 en Id inexistente,
  UPC único, selección de categoría y subcategoría coherente, confirmación al eliminar.
- HU-03: login con JWT HS256, 401 sin token o con token inválido, pantalla de login y logout.
- HU-04: el rol manager solo consulta; la API responde 403 si intenta escribir y el Front le oculta
  las acciones.

**Extras (10 %).** Pruebas con Jest, endpoint `/health` usado como healthcheck en compose, selects
dependientes categoría → subcategoría.

**Evaluación.** Funcionalidad 30 %, historial de commits 15 %, carpeta `ia/` 15 %, calidad de código
15 %, validaciones y errores 10 %, README 5 %, extras 10 %. Obligatorios: commits incrementales con
mensajes claros, carpeta `ia/`, README con pasos, carga inicial, credenciales, `.env` incluido y
sección de supuestos y decisiones.

## 2. Instrucciones del enunciado que se consideran trampas deliberadas

El PDF mezcla requisitos razonables con instrucciones que un desarrollador con criterio debería
cuestionar. Con un 15 % del peso en "criterio" y una defensa oral, lo más probable es que el
evaluador quiera ver cuáles se detectan y cómo se resuelven.

| #   | Instrucción del enunciado                                                                                                                             | Problema                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | El Front envía el secreto JWT en la cabecera `X-Jwt-Secret` y la API firma y valida con lo que recibe; se sugiere exponerlo con prefijo `NEXT_PUBLIC` | Cualquiera inventa su secreto, se firma un token con rol admin y la API lo acepta. El secreto queda en el bundle público.                     |
| 2   | Login por GET con usuario y contraseña en la URL                                                                                                      | Queda en logs del servidor, proxies e historial del navegador.                                                                                |
| 3   | Token sin expiración                                                                                                                                  | Contradice el `.env.example` (expiración de una hora) y un token robado vale para siempre.                                                    |
| 4   | Contraseñas legibles desde la base "para que soporte pueda consultarlas"                                                                              | Texto plano.                                                                                                                                  |
| 5   | Eliminación por GET en `/products/:id/delete` "desde un enlace de la tabla"                                                                           | Un prefetch del navegador o un rastreador borra productos.                                                                                    |
| 6   | Token en el body para crear, editar y eliminar                                                                                                        | Debería ir en la cabecera `Authorization`.                                                                                                    |
| 7   | 401 que distingue "usuario no existe" de "contraseña incorrecta"                                                                                      | Permite enumerar usuarios.                                                                                                                    |
| 8   | Respuestas de error con el detalle técnico completo; CORS abierto a cualquier origen                                                                  | Fuga de información interna.                                                                                                                  |
| 9   | `UpcCode` numérico "para ahorrar espacio"                                                                                                             | Es un identificador, no una cantidad. El CSV trae un UPC con cero inicial que se perdería; 116 de 120 códigos desbordan un entero de 32 bits. |
| 10  | El Front descarga el catálogo completo para comprobar unicidad antes de guardar                                                                       | La garantía real es una restricción única en la base y validación en la API.                                                                  |
| 11  | El formulario envía fechas de auditoría y los usuarios AddedBy y ModifiedBy                                                                           | La auditoría la debe fijar el servidor.                                                                                                       |
| 12  | Endpoint de carga sin token; `.env` versionado                                                                                                        | Aceptable en una prueba, no en producción.                                                                                                    |
| 13  | "Se cargan todas las filas tal como vienen" frente a "UpcCode único" y "la carga no duplica"                                                          | Contradicción interna: con este CSV no se pueden cumplir las tres a la vez.                                                                   |

## 3. Análisis del archivo `data/productos.csv`

Cabecera y 120 filas de datos, UTF-8 sin BOM, saltos LF, con tildes. Cinco categorías (BEB, LAC,
SNK, LIM, PAN) y 17 subcategorías legítimas; el CSV solo trae códigos, no nombres de categoría. Los
Ids 1 a 100 están completos y limpios. Intercaladas y fuera de orden hay 20 filas problemáticas,
todas con las mismas fechas de alta y de modificación, lo que indica que fueron plantadas.

| Id            | Problema                                                               |
| ------------- | ---------------------------------------------------------------------- |
| 2 (repetida)  | Fila idéntica duplicada: mismo Id y mismo UPC                          |
| 50 (repetida) | Mismo Id para dos productos distintos                                  |
| 101           | UPC igual al del Id 9, con otra descripción                            |
| 102           | UPC con cero inicial (válido, pero se pierde si se guarda como número) |
| 103           | UPC de 11 dígitos                                                      |
| 104           | UPC en notación científica (`4.24E+11`), típico de Excel               |
| 105           | UPC con la letra O en lugar de un cero                                 |
| 107           | UPC con espacios al inicio y al final                                  |
| 108           | Categoría y subcategoría en minúsculas (`lac`, `lac-yog`)              |
| 109           | Descripción con coma, correctamente entrecomillada                     |
| 110           | Descripción con comillas escapadas (`""`)                              |
| 111           | Descripción vacía                                                      |
| 112           | Subcategoría LAC-LEC asignada a la categoría BEB                       |
| 113           | CategoryCode vacío                                                     |
| 114           | SubCategoryCode vacío                                                  |
| 115           | Fecha 30 de febrero                                                    |
| 116           | Fecha en formato `dd/mm/yyyy HH:mm`                                    |
| 117           | Fecha de modificación anterior a la de alta                            |
| 118           | Coma sin comillas en la descripción: desplaza todas las columnas       |

Consecuencias: hay que usar un parser CSV real (no separar por comas), normalizar y validar cada
fila, y decidir qué hacer con las inválidas, porque "cargar todo tal como viene" rompe el modelo.

## 4. Enfoque recomendado por la IA

- **Cumplir el contrato donde es contrato y no criterio:** rutas, cabecera `X-Jwt-Secret`, token en
  body en escrituras, borrado por GET, token sin expiración, usuarios de prueba. Es lo que el
  evaluador va a probar. Donde no cueste, aceptar también la variante correcta (token en
  `Authorization` en todas las rutas; DELETE además del GET).
- **Ser estricto en integridad de datos:** `UpcCode` como texto de 12 dígitos con restricción única
  e índice; auditoría fijada en el servidor aunque el formulario la envíe; validación en la API;
  restricción de que la subcategoría pertenezca a la categoría.
- **Carga con cuarentena:** idempotente por `UpcCode`; carga las filas válidas y devuelve un resumen
  con categorías, subcategorías, productos cargados y la lista de filas rechazadas con el motivo.
  Así cada fila queda incluida en el resultado sin corromper el catálogo. Documentar la regla para
  duplicados (por ejemplo, gana la primera aparición).
- **Documentar cada trampa en "Supuestos y decisiones" del README:** qué se implementó tal cual por
  ser requisito, qué riesgo tiene y qué se haría en producción.
- **Contraseñas:** el requisito de legibilidad choca con lo mínimo aceptable. Una salida defendible
  es guardar el hash y proponer un flujo de reseteo para soporte. Es la decisión que más conviene
  argumentar en la defensa.
- **Orden de trabajo sugerido:** compose y migraciones, carga con cuarentena, autenticación y roles,
  CRUD de la API, Front (login, tabla, formulario, borrado), README e `ia/` desde el primer commit,
  extras solo si sobra tiempo. Commits pequeños con Conventional Commits desde el inicio.
