# Changelog

Todos los cambios notables del Front se documentan aquí. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[versionado semántico](https://semver.org/lang/es/).

## [Unreleased]

### Agregado

- Gobernanza del proyecto: reglas de estructura, convenciones, calidad, seguridad y entrega
  (`docs/GOVERNANCE.md`, `AGENTS.md`).
- Registro de decisiones de arquitectura con 9 ADR sobre las diferencias con el enunciado
  (`docs/adr/`).
- Línea gráfica y mock de pantallas aprobados (`docs/design/mockups.html`).
- Pantalla de inicio de sesión con validación por campo, mostrar u ocultar la contraseña y aviso de
  sesión vencida (HU-03).
- Marco de la aplicación: barra lateral contraíble, encabezado con buscador y menú de usuario con
  rol y cierre de sesión, barra inferior en móvil (HU-03).
- Catálogo: categorías con su parte del catálogo, la categoría elegida con sus subcategorías como
  pestañas y sus productos con filtro por descripción o UPC; la selección vive en la URL y sin ella
  se abre la primera categoría (HU-01, HU-02).
- Origen de los datos en el catálogo: si vienen de la base o de la maquetación, la última carga
  masiva con su resultado y acceso al historial y a una carga nueva.
- Listado de productos con búsqueda por descripción o UPC, detalle con etiqueta de código de
  barras, alta y edición con vista previa, y eliminación con confirmación (HU-02).
- Conexión con la API real para iniciar y cerrar sesión, renovar la sesión ante un 401 y
  reconstruirla al recargar (HU-03).
- Cambio de contraseña: obligatorio al entrar con una contraseña temporal y disponible desde el menú
  de la cuenta (HU-03).
- Administración de usuarios: alta con contraseña temporal, cambio de rol, desactivar y reactivar,
  y restablecer contraseña con la temporal mostrada una sola vez (HU-03).
- Administración de roles: roles propios con sus permisos agrupados por recurso; los del sistema
  solo se consultan (HU-03).
- Catálogo y productos con datos de maquetación de la misma forma que el contrato, hasta que la API
  los publique; se cambia con `NEXT_PUBLIC_CATALOG_SOURCE` (HU-01, HU-02).
- Ejemplos de formato en los campos de correo, contraseña, descripción y código UPC; la etiqueta
  visible se mantiene (HU-02, HU-03).
- Favicon a partir del logo: `favicon.ico` (16, 32 y 48 px), `icon.svg` dibujado sobre una
  cuadrícula de 16 px para que las barras se vean nítidas, y `apple-icon.png` de 180 px.
- Spinner central mientras hay peticiones en curso o carga una ruta; espera 120 ms antes de
  aparecer, se queda al menos 300 ms, no se apaga entre dos peticiones seguidas y cubre también
  los diálogos abiertos.
- Transiciones entre pantallas y animación de diálogos, menús, aviso de éxito, errores y contenido
  cargado; se desactivan con `prefers-reduced-motion`.
- Tablas de productos y usuarios con buscador rápido, orden por cada columna (ascendente,
  descendente y orden de la API), paginado de 10, 25 o 50 filas y el estado en la URL. En móvil, el
  orden se elige con un selector (HU-02, HU-03).
- Acciones de cada fila con estado al pasar el cursor que se distingue de la fila, y tooltip al
  pasar el cursor o llegar con el teclado.
- Solicitud a la API de paginado, búsqueda y orden en `GET /products` y `GET /users`
  (`docs/solicitudes/SOL-001-paginado-busqueda-orden.md`).
- Carga masiva de productos (maquetación): histórico de cargas con búsqueda, orden y paginado;
  nueva carga en tres pasos (archivo, columnas a partir del encabezado de `data/productos.csv` y
  revisión); resumen con el resultado por fila, lo que quedó en la base, los motivos de rechazo,
  el detalle fila por fila con el valor original frente al guardado y la descarga del reporte.
- Solicitud a la API de los endpoints de carga masiva (`docs/solicitudes/SOL-002-carga-masiva.md`).
- Adaptador HTTP de la carga masiva según el contrato 1.4 (subida `multipart`, histórico, avance,
  filas y reporte), activo por defecto; `NEXT_PUBLIC_IMPORTS_SOURCE=mock` vuelve a la simulación.

### Corregido

- El contenido ya no se angosta al cambiar de pantalla ni mientras se ve el spinner: la barra de
  desplazamiento vertical está siempre presente (`overflow-y: scroll`; `scrollbar-gutter` no
  reservaba el canal en las pantallas cortas) y la tabla de productos ya no abre una barra
  horizontal.
- El spinner ya no se abre durante la transición entre pantallas, donde quedaba tapado por el
  esqueleto y el velo caía de golpe al terminar. Si al acabar la transición sigue habiendo
  trabajo, aparece tras el retardo de siempre.

### Cambiado

- Catálogo y productos siguen el contrato 1.3 de la API: los conteos salen de `productCount` de
  `/categories` y los productos de una categoría o subcategoría se piden con los filtros de
  `GET /products`, que ahora responde por páginas. Tras crear, editar o borrar un producto se
  descarta la caché de categorías para que los conteos no queden viejos.
- Carga masiva alineada con el diseño de la API: permisos `imports:read` e `imports:create`, una
  sola carga en proceso (409), usuarios de prueba en lugar de usuarios de auditoría y las cargas
  por consola a nombre de «consola».
- Catálogo y productos van contra la API por defecto; `NEXT_PUBLIC_CATALOG_SOURCE=mock` vuelve a la
  maquetación.
- Al editar un producto, el UPC es de solo lectura: la API rechaza cambiarlo (ADR-021).
- Barra lateral: el enlace bajo el cursor se aclara y adelanta su icono; el activo lleva marca e
  icono amarillos. Al contraerse anima el ancho y desvanece los textos; contraída, cada enlace
  muestra su nombre en un tooltip. El botón para contraer pasa al pie de la barra.

- Estilos con Tailwind CSS 4 sobre los tokens de la línea gráfica en lugar de CSS Modules (D-07).
- Estructura en diseño atómico con grupos de rutas `(auth)` y `(app)` (D-08).
- Consumo de servicios con arquitectura hexagonal por módulo en `core/` (D-13).
- Todos los textos de pantalla centralizados en `common/i18n/messages/es.json` con next-intl (D-14).
- Rutas, permisos, límites y demás valores compartidos centralizados en `common/` (D-15).

### Corregido

- Con dos pestañas abiertas, la sesión ya no se cierra cuando ambas la renuevan a la vez: tras un
  refresh rechazado se reintenta la petición una vez antes de volver al login (HU-03, ADR-019).

### Seguridad

- El inicio de sesión envía las credenciales en el cuerpo de la petición, no en la URL (HU-03).
- El Front no conoce ni envía el secreto que firma los tokens (HU-03).
- Al vencer la sesión, se vuelve al inicio de sesión con un aviso (HU-03).
- El navegador no guarda el token, el rol ni los permisos: la sesión se reconstruye con
  `GET /auth/me` y vive en memoria (HU-03, D-09).
- El token nunca va dentro de los datos del producto (HU-02).
- Eliminar pide confirmación y usa el método DELETE; no hay enlaces que borren (HU-02).
- No se versiona ningún archivo `.env`; se parte de `.env.example` (README).
- Las fechas y usuarios de auditoría se muestran de solo lectura y no se envían (HU-02).
- El aviso de UPC repetido viene de la API; el Front no descarga el listado para comprobarlo
  (HU-02).
