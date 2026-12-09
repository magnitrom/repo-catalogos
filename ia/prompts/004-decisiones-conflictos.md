# 004 · Decisiones sobre los 16 conflictos con el enunciado

- **Fecha:** 2026-12-09
- **Fase:** Antes de escribir código
- **Proyectos:** API y Front

## Prompt (literal)

> Mis decisiones sobre los 16 puntos. Criterio general: prevalecen las buenas prácticas; cada desvío
> del enunciado se documenta en un ADR en docs/adr/ del proyecto afectado (ambos si toca a los dos)
> y se lista en la tabla «Diferencias con el enunciado» del README, con la petición equivalente
> lista para probar con curl.
>
> 1. Login: alternativa B. POST /auth/login con { username, password } en el body JSON. El login por
>    GET deja usuario y contraseña en los logs del servidor, en proxies y en el historial del
>    navegador. ADR.
> 2. JWT*SECRET: alternativa B. El secreto vive solo en la API (variable JWT_SECRET del servidor);
>    el Front no lo conoce, no lo envía y no existe NEXT_PUBLIC_JWT_SECRET. Todo lo que lleva
>    NEXT_PUBLIC* queda en el bundle público, así que cualquiera podría leer el secreto y firmar un
>    token de admin. Si llega el header X-Jwt-Secret, la API lo ignora. ADR.
> 3. Expiración del token: alternativa B. El token expira según JWT_EXPIRES_IN (8h por defecto, una
>    jornada de trabajo); al vencer, la API responde 401 y el Front vuelve al login con un mensaje.
>    Un token sin expiración que se roba vale para siempre. ADR.
> 4. Almacenamiento del token: alternativa B. La API entrega el token en una cookie httpOnly,
>    SameSite=Strict, Secure en producción, con la misma duración que el token; el Front no lo lee
>    ni lo guarda (fetch con credentials: 'include'). localStorage queda al alcance de cualquier
>    script inyectado (XSS). El Front guarda solo el rol y el nombre del usuario para la interfaz,
>    que no sirven para autenticarse. Logout: POST /auth/logout borra la cookie. ADR.
> 5. Transporte del token: alternativa B. Ningún token viaja en el body. El navegador usa la cookie;
>    clientes como curl o Postman usan Authorization: Bearer en todos los métodos. Mezclar la
>    credencial con los datos del producto la expone en logs de cuerpos y complica la validación.
>    ADR.
> 6. Contraseñas: alternativa B. Hash con bcrypt (costo 12). Soporte no lee contraseñas: las
>    restablece con el comando npm run user:reset-password -- <usuario>, que genera una temporal o
>    desde la interfaz de usuario. Una contraseña legible desde la base de datos se filtra completa
>    con cualquier fuga. ADR.
> 7. Mensaje de login inválido: alternativa B. Un solo 401 «Usuario o contraseña incorrectos» para
>    ambos casos. Distinguirlos permite averiguar qué usuarios existen. ADR.
> 8. Errores inesperados: alternativa B. Hacia el cliente: { statusCode: 500, error, message
>    genérico, requestId }. El detalle completo (mensaje, stack, consulta) va al log con el mismo
>    requestId, para que soporte lo encuentre. En local, EXPOSE_ERROR_DETAILS=true agrega el detalle
>    a la respuesta; en cualquier otro entorno está apagado. ADR.
> 9. CORS: alternativa B. Solo el origen de CORS_ORIGIN (por defecto http://localhost:3001), con
>    credentials habilitado para la cookie. Abierto a cualquier origen, cualquier sitio podría usar
>    la API desde el navegador de un usuario. ADR.
> 10. Eliminar: alternativa B. DELETE /products/:id; no existe GET /products/:id/delete. En el Front
>     el botón abre la confirmación y la petición sale por lib/api. Un GET que borra se dispara con
>     prefetch, rastreadores o un enlace pegado. ADR.
> 11. .env: alternativa B. No se versiona ningún .env; .env.example tiene todas las variables con
>     valores de prueba listos para usar, y el README indica un solo paso (cp .env.example .env)
>     para la API y otro para el Front. Un .env versionado termina con secretos reales en el
>     historial. ADR.
> 12. Carga inicial: alternativa B, sin endpoint HTTP. La carga se ejecuta solo con npm run db:load
>     (CLI, idempotente). Exigir token tampoco sirve: la carga es la que crea los usuarios, así que
>     no habría con quién autenticarse. Un endpoint público permitiría a cualquiera dispararla. ADR.
> 13. UpcCode: alternativa B. varchar(12) con restricción de exactamente 12 dígitos e índice único;
>     en la API viaja como texto. Como número pierde los ceros a la izquierda (fila 102 del CSV) y
>     no entra en int4 (116 de 120 filas). ADR, con la fila 102 como evidencia.
> 14. Auditoría: alternativa B. La API fija dateAdded y addedBy al crear, y updatedDate y modifiedBy
>     al editar, con el reloj del servidor y el usuario del token; si el Front los envía, se
>     ignoran. El Front los muestra como solo lectura. Datos enviados por el cliente se pueden
>     falsificar. ADR.
> 15. Unicidad del UPC: alternativa B. La garantía es la restricción única en la base de datos, y la
>     API responde 409 «El código UPC ya existe». El Front muestra ese error en el campo upcCode,
>     sin descargar el listado para verificarlo antes. La verificación en el Front tiene condición
>     de carrera y cuesta una descarga completa por envío. ADR.
> 16. Carga del CSV: alternativa B, con cuarentena. Se normaliza lo recuperable (espacios, formatos
>     de fecha, UPC con ceros faltantes solo si es inequívoco) y se carga lo válido. Lo inválido se
>     rechaza con su número de fila y motivo. Un duplicado de UPC se resuelve a favor de la primera
>     aparición y las siguientes se rechazan. Una subcategoría que no pertenece a su categoría se
>     rechaza. El resumen final informa categorías, subcategorías y productos cargados, filas
>     rechazadas por motivo, y deja el detalle en un archivo de reporte. Insertar todo tal cual
>     choca con el UPC único y los tipos de fecha. ADR.

## Qué hizo la IA

1. Escribió 16 ADR en la API y 9 en el Front (los puntos que lo afectan), con índice, cada uno con
   enunciado, decisión, por qué, consecuencias y petición equivalente o comprobación en pantalla.
2. Reescribió la sección 8 de las dos gobernanzas con la tabla Requisito | Decisión | ADR y ajustó
   las secciones afectadas: contrato de la API (POST login, logout, DELETE, sin `/load`), scripts
   (`user:reset-password`), variables (`JWT_EXPIRES_IN`, `COOKIE_SECURE`, `CORS_ORIGIN`,
   `EXPOSE_ERROR_DETAILS`), base de datos (`varchar(12)`, `password_hash`), dependencias
   (`cookie-parser`), estructura (`interfaces/cli/`, `reports/`), y en el Front sesión sin token,
   `credentials: 'include'`, sin `NEXT_PUBLIC_JWT_SECRET`.
3. Creó la tabla «Diferencias con el enunciado» en el README de cada proyecto, con enlace al ADR y
   la forma de probarlo.
4. Añadió las entradas del grupo Seguridad en los dos CHANGELOG, `AGENTS.md` y `CONTEXT.md`.

## Qué se hizo con la respuesta

Decisiones de la persona aplicadas tal cual. Diferencia respecto al prompt: en el punto 6 se
documenta solo el restablecimiento por comando; el restablecimiento «desde la interfaz de usuario»
queda fuera del alcance porque el PDF excluye la administración de usuarios desde el Front, y así se
indica en el ADR-006.
