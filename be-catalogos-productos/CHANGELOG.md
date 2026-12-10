# Changelog

Todos los cambios notables de la API se documentan aquí. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[versionado semántico](https://semver.org/lang/es/).

## [Unreleased]

### Agregado

- Gobernanza del proyecto: reglas de arquitectura, convenciones, calidad, seguridad y entrega
  (`docs/GOVERNANCE.md`, `AGENTS.md`).
- Registro de decisiones de arquitectura con 22 ADR sobre las diferencias con el enunciado
  (`docs/adr/`).
- Esquema de base de datos completo: catálogo, productos, usuarios, roles, permisos y sesiones, con
  el código UPC único y validado como 12 dígitos (HU-01).
- Carga inicial del CSV con `npm run db:load`: cada fila queda aceptada, normalizada, aceptada con
  observaciones o rechazada con su motivo; resumen en consola y reporte por fila (HU-01).
- La carga crea los roles, los permisos y los dos usuarios de prueba, y puede repetirse sin duplicar
  ni modificar datos (HU-01).
- `GET /health` informa si la API y la base de datos responden (HU-01).
- Inicio y cierre de sesión, renovación de la sesión y consulta del usuario actual (HU-03).
- Cambio de contraseña y restablecimiento por un admin o por comando de consola, con contraseña
  temporal de cambio obligatorio (HU-03).
- Administración de usuarios y roles: crear cuentas, cambiarles el rol, desactivarlas y crear roles
  propios con un subconjunto de permisos (HU-03).
- Formato único de error con identificador de petición, validación de los datos de entrada y
  documentación OpenAPI en `/docs` (HU-03).
- Alta, consulta, edición y eliminación de productos, con categoría y subcategoría coherentes y la
  auditoría fijada por el servidor (HU-02).
- Consulta de categorías y subcategorías para los formularios del Front (HU-02).
- Un manager consulta productos y catálogo pero no puede crearlos, editarlos ni eliminarlos (HU-04).
- Los listados de productos y de usuarios se buscan, filtran, ordenan y paginan en la API, con el
  total de resultados para numerar las páginas; la búsqueda de productos no distingue mayúsculas ni
  tildes y encuentra también por parte del UPC (HU-02, HU-03).
- Las categorías y subcategorías informan cuántos productos tienen (HU-02).
- Carga masiva por la web para admin: subir un CSV separado por coma o punto y coma, elegir qué
  columna llena cada campo, seguir el avance y revisar el resultado fila por fila o descargar el
  reporte. Usa la misma política que la carga por consola, una carga a la vez (ADR-023, HU-01).
- Histórico de cargas: la carga por consola y la de la web quedan registradas con su resumen y su
  detalle (ADR-023, HU-01).
- La API puede levantarse en el compose con `docker compose --profile api up -d --build`; aplica las
  migraciones al arrancar y usa `/health` como healthcheck (HU-E2).

### Cambiado

- El código UPC no se edita después del alta; para corregirlo se elimina el producto y se crea de
  nuevo (ADR-021, HU-02).
- Los campos de auditoría guardan usuarios de hasta 150 caracteres, como las cuentas (HU-02).
- El listado de productos y el de usuarios devuelven una página con el total en lugar de todas las
  filas; los textos se ordenan en español (contrato 1.3).
- La carga inicial da al rol admin los permisos nuevos sin revertir lo que se haya editado de los
  demás roles (HU-03).
- Cada motivo del reporte de la carga trae un código estable además del texto, y el resumen agrupa
  los rechazos por ese código (HU-01).

### Corregido

- Un texto con el carácter nulo en el cuerpo, la búsqueda o la ruta responde 400 con el campo en
  lugar de un error interno; los errores de validación ya no se repiten en `details`.
- Un cuerpo JSON con más de 16 niveles anidados responde 400 en lugar de un error interno.
- En los listados, un parámetro vacío se trata como ausente, de modo que el «Todos» de un filtro
  ya no responde con error. La búsqueda sin tildes no depende del idioma con que se creó la base.

### Seguridad

- El inicio de sesión se hace por POST con las credenciales en el cuerpo, no en la URL (HU-03).
- El secreto que firma los tokens vive solo en el servidor; el Front no lo conoce (HU-03).
- El token de acceso vence a los 15 minutos y se renueva solo; la sesión dura 7 días desde el
  inicio y cerrar sesión, desactivar al usuario o restablecer su contraseña la cortan en la
  petición siguiente (HU-03).
- Los permisos se leen de la base en cada petición: un cambio de rol aplica de inmediato (HU-03).
- Login y renovación de sesión admiten 5 intentos por minuto por dirección (HU-03).
- El token viaja en una cookie que el navegador no deja leer a los scripts; hay cierre de sesión
  (HU-03).
- El token nunca va dentro de los datos del producto; se acepta cookie o cabecera en todo método
  (HU-02).
- Las contraseñas se guardan cifradas con hash; soporte las restablece con un comando (HU-01,
  HU-03).
- Un inicio de sesión fallido responde siempre el mismo mensaje (HU-03).
- Los errores inesperados no exponen detalle interno; soporte lo busca en el log por identificador
  (HU-02).
- Solo el Front autorizado puede llamar a la API desde un navegador (HU-03).
- Eliminar un producto exige el método DELETE; no existe un enlace que borre (HU-02).
- No se versiona ningún archivo `.env`; se parte de `.env.example` (README).
- La carga inicial se ejecuta solo desde un comando, no desde la red (HU-01).
- El código UPC se guarda como texto de 12 dígitos para no perder ceros iniciales (HU-01, HU-02).
- Las fechas y usuarios de auditoría los fija el servidor; si el cliente los envía, la petición se
  rechaza (HU-02).
- La unicidad del UPC la garantiza la base de datos y la API responde 409 (HU-02).
- La carga inicial rechaza con motivo las filas inválidas del CSV y deja un reporte (HU-01).
