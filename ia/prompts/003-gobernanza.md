# 003 · Gobernanza de los dos proyectos

- **Fecha:** 2026-12-09
- **Fase:** Antes de escribir código
- **Proyectos:** API y Front

## Prompt (literal)

> Arranquemos el proyecto creando su gobernanza a partir de
> paquete_candidato/PruebaTecnica_Productos_UPC.pdf. Son dos gobernanzas distintas, una por
> proyecto:
>
> - Backend: repo/be-catalogos-productos/docs/GOVERNANCE.md
> - Frontend: repo/fe-catalogos-productos/docs/GOVERNANCE.md Ambas en español. Cada una se lee sola:
>   repetí en las dos las reglas comunes, adaptadas a su proyecto, y enlazá a la otra solo para el
>   contrato de la API. Antes de escribir, leé el PDF completo,
>   paquete_candidato/data/productos.csv, docker-compose.yml, .env.example y README.md.
>
> Contexto que las dos gobernanzas tienen que respetar:
>
> - Stack obligatorio y no negociable: API en Node.js con NestJS, Front en ReactJS con Next.js (App
>   Router), PostgreSQL con el docker-compose.yml entregado. ORM de preferencia Prisma. TypeScript.
>   Node 22 LTS, npm. Puertos 5432 (BD), 3000 (API), 3001 (Front), 8080 (Adminer, opcional, perfil
>   tools). Zona horaria UTC en todo.
> - Tiempo limitado: lo obligatorio es HU-01 a HU-04; los extras HU-E1 a HU-E3 van solo si lo
>   obligatorio está completo. Las gobernanzas tienen que ser livianas: ninguna regla puede costar
>   más tiempo del que ahorra.
> - Entrega: el PDF pide un único enlace a un repositorio público, antes de las 10:00 p. m. hora de
>   El Salvador; los commits posteriores no cuentan. Si repo/ es un único repositorio con los dos
>   proyectos, la carpeta ia/, el docker-compose.yml, CONTEXT.md y un README general van en la raíz
>   repo/; Después hay una defensa de 30–45 minutos con un cambio en vivo.
> - Se evalúa: funcionalidad 30 %, historial de commits 15 %, uso de IA documentado 15 %, calidad y
>   arquitectura en NestJS y Next.js 15 %, validaciones y manejo de errores 10 %, README 5 %, extras
>   10 %.
>
> REGLAS COMUNES (van en las dos gobernanzas, adaptadas):
>
> - Párrafo de apertura: todo cambio sigue esta gobernanza; si una regla deja de servir se cambia
>   aquí con su registro de decisión, no se ignora.
> - Principios base: Contrato primero; Reglas de negocio en el servidor (el Front valida para la
>   experiencia, la API decide); Seguro por defecto; Reproducible; KISS; DRY con regla de tres;
>   Entrega incremental; Documentación al día (el código y su documentación cambian en el mismo
>   commit); Explicable (todo se puede explicar y modificar en vivo en la defensa).
> - Generales de código: TypeScript estricto (strict, noUncheckedIndexedAccess) sin any explícito;
>   import type para tipos; ESLint y Prettier (comillas simples, punto y coma, 100 columnas); TSDoc
>   en las fronteras públicas; comentarios que explican el porqué; sin console.log ni código
>   comentado en commits; un solo idioma para el código y los commits (decidilo y registralo);
>   documentación y mensajes al usuario en español.
> - Fechas: UTC ISO 8601 (YYYY-MM-DDTHH:mm:ssZ) en todo intercambio con la API; campos JSON en
>   camelCase (upcDescription, upcCode, categoryCode, subCategoryCode, dateAdded, updatedDate,
>   addedBy, modifiedBy).
> - Dependencias: dependencia nueva justificada en el commit (para qué, alternativa, licencia); una
>   sola librería por necesidad (dejá la lista); versiones exactas (sin ^ ni ~) y package-lock.json
>   commiteado; npm audit antes de la entrega con cada override justificado; sin saltos de versión
>   mayor durante la prueba.
> - Decisiones: cada decisión técnica o desvío del enunciado se registra en «Supuestos y decisiones»
>   del README del proyecto (qué se decidió, por qué, qué se descartó, qué cuesta si está mal); no
>   se edita una decisión anterior, se agrega otra que la reemplaza.
> - Ramas, commits y entrega: main siempre funcional; ramas cortas feature/<hu>-<tema>; sin force
>   push sobre main; nunca un único commit con todo; Conventional Commits con alcance
>   (feat(products): …, feat(auth): …, fix(load): …, fix(front): …, test: …, docs: …, chore: …);
>   cada commit deja el proyecto compilando y cita la HU cuando aplica; un feat o fix actualiza el
>   CHANGELOG del proyecto en el mismo commit; nunca credenciales reales; push con margen antes de
>   la hora límite; etiqueta v1.0.0 en el commit entregado y [Unreleased] pasa a [1.0.0] con la
>   fecha.
> - Uso de IA: carpeta ia/ obligatoria en la raíz del repositorio con README.md (herramientas y cómo
>   se usaron), prompts/ (incluido este prompt) y planes/ (el plan de arquitectura de cada proyecto
>   se guarda antes de codificar); por cada aporte de la IA, qué se aceptó, se modificó o se
>   descartó, y por qué. Cada proyecto tiene su AGENTS.md con las reglas esenciales (stack,
>   arquitectura, convenciones, comandos, qué no tocar) y el enlace a su gobernanza.
> - Documentación por proyecto: README.md, CHANGELOG.md (Keep a Changelog, versionado semántico,
>   [Unreleased] con Agregado, Cambiado, Corregido y Seguridad; una línea por entrada, en lenguaje
>   de usuario, con la HU entre paréntesis), docs/GOVERNANCE.md y AGENTS.md. En la raíz: README
>   general (cómo levantar todo en orden: BD → API → carga → Front), CONTEXT.md (glosario: UPC,
>   Categoría, SubCategoría, Producto, carga inicial, admin, manager, auditoría, con el nombre usado
>   en el código) e ia/. Regla: la gobernanza define la regla, el README la explica, el CHANGELOG
>   cuenta qué cambió y CONTEXT.md fija el vocabulario; un dato no se escribe en dos lugares, se
>   enlaza.
> - PAra utilización de librerias se utilizará el patrón plugin adaptador
>
> DOCUMENTO 1: repo/be-catalogos-productos/docs/GOVERNANCE.md (con índice)
>
> 1. Objetivo y alcance: dentro (carga inicial, CRUD de productos, consulta de solo lectura de
>    categorías y subcategorías, login JWT, roles admin y manager, /health); fuera (CRUD de
>    categorías y subcategorías, administración de usuarios, el Front).
> 2. Principios: los comunes más Contrato publicado en OpenAPI (@nestjs/swagger en /docs) y validado
>    con class-validator o Zod; Arquitectura hexagonal (las reglas viven en el dominio y no conocen
>    NestJS, el ORM, HTTP, JWT ni el CSV; las dependencias apuntan hacia el dominio); falla al
>    arrancar si falta configuración.
> 3. Estructura: tabla Carpeta | Responsabilidad | No va aquí. src/<módulo>/ (auth, products,
>    catalog, load, health) con domain/ (entidades, objetos de valor como UpcCode, reglas, errores
>    tipados; sin NestJS ni ORM), application/ (casos de uso CreateProduct, UpdateProduct,
>    DeleteProduct, GetProduct, ListProducts, Login, LoadCatalog y puertos ProductRepository,
>    CatalogRepository, UserRepository, TokenService, PasswordHasher, CatalogSource, Clock),
>    infrastructure/ (adaptadores: ORM, JWT, CSV, hash, y mapeos dominio ↔ ORM), interfaces/http/
>    (controladores delgados, DTO, guards) y <módulo>.module.ts (enlaza puertos con adaptadores por
>    tokens de inyección). Además src/common/, src/config/, prisma/ o drizzle/, test/. Un módulo sin
>    reglas propias (health, catalog) puede ser un servicio simple: registralo. Receta: domain →
>    application con su puerto → prueba con adaptador en memoria → adaptador real → controlador, DTO
>    y guard → módulo → OpenAPI, README y CHANGELOG.
> 4. Convenciones:
>    - Nombres en tabla Elemento | Convención | Ejemplo: archivos kebab-case con sufijo de rol
>      (create-product.use-case.ts, product.repository.port.ts, prisma-product.repository.ts,
>      products.controller.ts, create-product.dto.ts, roles.guard.ts); clases PascalCase; puertos
>      sin prefijo I y adaptadores con la tecnología como prefijo (PrismaProductRepository,
>      JwtTokenService); tokens de inyección, constantes y variables de entorno en UPPER_SNAKE_CASE;
>      errores de dominio con sufijo Error; pruebas <archivo>.spec.ts y test/<módulo>.e2e-spec.ts.
>    - Regla de dependencias entre capas aplicada con ESLint (import/no-restricted-paths o
>      eslint-plugin-boundaries).
>    - API: las rutas del PDF tal cual (/auth/login, /products, /products/:id, /products/:id/delete,
>      /categories, /categories/:categoryCode/subcategories, /load, /health); un solo formato de
>      error ({ statusCode, error, message, details? }) desde un filtro global: 400 con el campo que
>      falla, 401, 403, 404, 409 UPC duplicado, 500; mensajes que dicen qué pasó y qué hacer.
>    - Base de datos: tablas en plural y snake_case (categories, sub_categories, products, users);
>      columnas snake_case mapeadas a camelCase; llave id; foráneas <entidad>\_id; restricciones e
>      índices con nombre (uq_products_upc_code, fk_products_sub_category_id); auditoría en
>      timestamptz UTC; el Id del CSV como source_id si sirve a la idempotencia (registralo); el
>      esquema cambia solo por migraciones.
>    - Scripts de npm: start:dev, build, start:prod, lint, format, test, test:e2e, db:migrate,
>      db:load.
>    - Configuración validada al arrancar (Joi o Zod en ConfigModule); .env.example completo y
>      comentado.
> 5. Calidad: Definition of Done por HU (criterios de aceptación, validación y códigos HTTP,
>    permisos en la API, pruebas en verde, lint limpio, OpenAPI, README y CHANGELOG al día, commit
>    con la HU); checklist previa al commit (domain/ y application/ sin infraestructura, sin datos
>    sensibles en logs, lint y test en verde); pruebas con Jest (HU-E1): campos obligatorios, UPC
>    único, subcategoría de la categoría, carga idempotente, login válido e inválido, 401 sin token
>    y 403 para manager en escrituras; casos de uso con adaptadores en memoria y e2e con supertest;
>    las pruebas no dependen del orden ni leen archivos fuera del repo (salvo el CSV); sin meta de
>    cobertura porcentual.
> 6. Rendimiento: índices en upc_code y foráneas; carga en lote, en transacción y con upsert;
>    listado acotado o paginado si el volumen lo exige (registralo); sin N+1 al devolver categoría y
>    subcategoría.
> 7. Observabilidad: logger de NestJS con tabla Nivel | Uso (error, warn incluidas filas rechazadas
>    de la carga, log con el resumen de la carga, debug solo local); identificador por request;
>    nunca contraseñas, tokens ni secretos en logs; /health (HU-E2) con API y BD, usado como
>    healthcheck.
> 8. Seguridad: reglas por defecto (secretos solo en el servidor, contraseñas con hash, tokens con
>    expiración, credenciales fuera de la URL, errores sin detalle interno, CORS restringido al
>    origen del Front, escrituras nunca por GET, auditoría tomada del token y del reloj del
>    servidor, .env fuera del repo salvo .env.example) y áreas sensibles (auth, guards, filtro de
>    excepciones, migraciones, carga). Se resuelve según «Conflictos», no por tu cuenta.
> 9. Dependencias: lo común, con la lista: ORM, validación, configuración, JWT, hash, CSV, OpenAPI,
>    pruebas.
> 10. Decisiones: lo común; primeras decisiones: ORM, arquitectura hexagonal (a qué módulos y por
>     qué), idioma del código, tipo del id de producto.
> 11. Ramas, commits y entrega: lo común.
> 12. Uso de IA: lo común.
> 13. Documentación: README del backend con requisitos, cómo levantar BD (y Adminer) y API, carga
>     inicial y su resumen, variables, credenciales y login con curl, comandos de prueba y lint,
>     tabla de endpoints (método, ruta, token, rol) y enlace a /docs, sección «Arquitectura»
>     (diagrama de capas en texto o Mermaid, tabla Puerto | Adaptador | Para qué, recorrido de POST
>     /products), «Cómo agregar un campo o un endpoint» y «Supuestos y decisiones»; CHANGELOG,
>     AGENTS.md.
> 14. Referencias: PDF, paquete del candidato, NestJS, el ORM, Keep a Changelog, Conventional
>     Commits.
>
> DOCUMENTO 2: repo/fe-catalogos-productos/docs/GOVERNANCE.md (con índice)
>
> 1. Objetivo y alcance: dentro (login y logout, listado de productos, detalle, formulario de crear
>    y editar, eliminación con confirmación, vista del manager sin opciones de escritura, selección
>    dependiente Categoría → SubCategoría en HU-E3); fuera (la API y su contrato, que viven en el
>    backend; CRUD de categorías y subcategorías; administración de usuarios).
> 2. Principios: los comunes más Contrato espejo (tipos y esquemas Zod en lib/contracts/ copiados
>    del OpenAPI del backend; toda respuesta se valida antes de usarse; el Front no inventa campos);
>    la API decide (los roles en el Front solo muestran u ocultan controles); Estados explícitos
>    (cada pantalla maneja cargando, vacío, error y éxito); Accesible lo básico (etiquetas, foco
>    visible, contraste, navegable con teclado); Responsive (usable en 375 px y en escritorio). Sin
>    arquitectura hexagonal: capas simples, registrado como decisión.
> 3. Estructura: tabla Carpeta | Responsabilidad | No va aquí para app/ (rutas: login, products,
>    products/[id], products/new, products/[id]/edit; layouts; sin llamadas directas a fetch),
>    components/ui/ (genéricos: botón, campo, tabla, diálogo de confirmación; sin conocer la API),
>    components/products/ (tabla, detalle y formulario de productos), lib/api/ (cliente HTTP único:
>    URL base, headers, token, X-Jwt-Secret, traducción de errores a mensajes), lib/contracts/
>    (esquemas y tipos del contrato), lib/session/ (guardar, leer y borrar la sesión y el rol;
>    ningún otro archivo toca el almacenamiento), lib/validation/ (esquemas del formulario), hooks/.
>    Receta para una pantalla o campo nuevo: contrato → cliente de la API → esquema del formulario →
>    componente → pantalla → prueba → README y CHANGELOG.
> 4. Convenciones:
>    - Nombres en tabla Elemento | Convención | Ejemplo: componentes PascalCase.tsx
>      (ProductTable.tsx, ProductForm.tsx, ConfirmDialog.tsx); hooks useCamelCase.ts
>      (useProducts.ts, useSession.ts); módulos de lib/ en kebab-case (api-client.ts,
>      product.schema.ts); carpetas de rutas en kebab-case; constantes y variables de entorno
>      UPPER_SNAKE_CASE; pruebas <archivo>.test.tsx.
>    - Server y Client Components: decidí cuáles pantallas son cliente (la sesión vive en el
>      navegador según el PDF) y registralo; "use client" solo donde hace falta.
>    - Estilos: una sola forma (CSS Modules o Tailwind, registrada); colores y espacios en
>      variables, sin valores sueltos repetidos.
>    - Formularios: una sola librería (react-hook-form con Zod o formularios controlados simples,
>      registrada); errores debajo de cada campo; botón deshabilitado mientras guarda.
>    - Fechas: se muestran en formato legible y se envían en UTC ISO 8601.
>    - Variables de entorno: solo NEXT*PUBLIC* para lo que puede ser público (URL de la API); lo
>      demás según «Conflictos».
>    - Scripts de npm: dev (puerto 3001), build, start, lint, format, test.
> 5. Calidad: Definition of Done por HU (criterios de aceptación, validación en el formulario,
>    mensajes de error de la API visibles, estados de carga, vacío y error, vista manager sin
>    escritura, lint y pruebas en verde, README y CHANGELOG al día, commit con la HU); checklist
>    previa al commit (funciona en 375 px y escritorio, sin fetch fuera de lib/api, sin
>    almacenamiento fuera de lib/session, sin console.log); pruebas con Jest y Testing Library:
>    cliente de la API (headers y token correctos, errores traducidos), sesión (guardar, leer,
>    borrar), validación del formulario (campos obligatorios, UPC duplicado), visibilidad por rol;
>    e2e con Playwright solo si alcanza el tiempo.
> 6. Rendimiento: el listado se pide una vez y se reutiliza (incluida la verificación de UPC
>    duplicado) en lugar de descargarlo en cada acción; las listas de categorías se cachean; las
>    subcategorías se piden al cambiar la categoría (HU-E3).
> 7. Observabilidad: sin console.log de depuración; todo error de la API se muestra al usuario con
>    un mensaje claro y nunca se descarta en silencio; nunca tokens ni contraseñas en la consola.
> 8. Seguridad: reglas por defecto (token fuera de localStorage, secretos nunca en NEXT*PUBLIC*, sin
>    credenciales en la URL, sin dangerouslySetInnerHTML, escrituras nunca por enlace GET, cerrar
>    sesión borra todo lo guardado) y áreas sensibles (lib/session, lib/api, manejo de roles). Se
>    resuelve según «Conflictos», no por tu cuenta.
> 9. Dependencias: lo común, con la lista: estilos, formularios, validación, estado del servidor si
>    se usa, pruebas.
> 10. Decisiones: lo común; primeras decisiones: Server vs Client Components, estilos, formularios,
>     manejo del estado del servidor, idioma del código.
> 11. Ramas, commits y entrega: lo común.
> 12. Uso de IA: lo común.
> 13. Documentación: README del frontend con requisitos, cómo levantarlo, variables, cómo apuntar a
>     la API, pantallas y qué ve cada rol, credenciales de prueba, comandos de prueba y lint,
>     sección «Arquitectura» (estructura de carpetas y recorrido de guardar un producto: pantalla →
>     formulario → cliente de la API → respuesta → mensaje), «Cómo agregar una pantalla o un campo»
>     y «Supuestos y decisiones»; CHANGELOG, AGENTS.md.
> 14. Referencias: PDF, contrato del backend (/docs), Next.js, Keep a Changelog, Conventional
>     Commits.
>
> Conflictos: el enunciado pide de forma explícita cosas que van contra prácticas seguras o contra
> la integridad de los datos. No los resuelvas solo ni los ignores. Antes de escribir la sección 8
> de cualquiera de las dos gobernanzas, revisá paquete_candidato/data/productos.csv y armá UNA tabla
> Requisito del PDF | Proyecto afectado (BE, FE o ambos) | Riesgo | Opción A: cumplir tal cual |
> Opción B: alternativa segura y si rompe la evaluación | Tu recomendación, con al menos:
>
> - Login por GET con usuario y contraseña en la URL.
> - JWT_SECRET enviado por el Front en el header X-Jwt-Secret y guardado en NEXT_PUBLIC_JWT_SECRET
>   (cualquiera puede firmar un token de admin).
> - Token sin expiración.
> - Token en localStorage.
> - Token en el body en crear, editar y eliminar, y en el header Authorization solo en los GET.
> - Contraseñas que soporte pueda leer desde la base de datos.
> - Error de login que distingue usuario inexistente de contraseña incorrecta.
> - Errores inesperados con el mensaje técnico completo en la respuesta.
> - CORS abierto a cualquier origen.
> - Eliminar con GET /products/:id/delete desde un enlace de la tabla.
> - .env commiteado en el repositorio.
> - POST /load sin token.
> - UpcCode guardado como campo numérico (pierde ceros a la izquierda).
> - DateAdded, AddedBy, UpdatedDate y ModifiedBy enviados por el Front.
> - Unicidad del UPC verificada en el Front descargando todo el listado (la API igual tiene que
>   garantizarla).
> - «Cargar todas las filas tal como vienen» frente a UPC único y subcategoría que pertenece a su
>   categoría: indicá qué encontraste en el CSV (duplicados, inconsistencias, formatos, filas
>   vacías, fechas fuera de formato). Mostrame la tabla y esperá mi decisión punto por punto. Cuando
>   decida, aplicá cada punto en la sección 8 de la gobernanza que corresponda (o de las dos) y
>   registralo en «Supuestos y decisiones» del README del proyecto afectado, en su CHANGELOG (grupo
>   Seguridad) y en ia/.
>
> Estilo: frases cortas, tablas donde se comparan elementos, sin relleno, líneas de hasta 100
> columnas, formateado con Prettier. Al terminar, creá en cada proyecto CHANGELOG.md con
> [Unreleased] y una entrada «Gobernanza del proyecto» en Agregado, y AGENTS.md; en la raíz,
> CONTEXT.md con el glosario inicial. Después dame, por proyecto, la lista de secciones pendientes y
> cualquier regla que no coincida con el estado actual del repositorio.

## Qué hizo la IA

1. Escribió `be-catalogos-productos/docs/GOVERNANCE.md` y
   `fe-catalogos-productos/docs/GOVERNANCE.md` con las 14 secciones pedidas; la subsección
   «Conflictos» de la sección 8 queda pendiente.
2. Tomó y registró las decisiones que el prompt delegaba (ver `decisiones.md`, fila 6).
3. Creó `CHANGELOG.md` y `AGENTS.md` en cada proyecto y `CONTEXT.md` en la raíz.
4. Armó la tabla de conflictos (`planes/003-conflictos-enunciado.md`) y la presentó para decidir
   punto por punto.

## Qué se hizo con la respuesta

Pendiente: decisión punto por punto de la tabla de conflictos.
