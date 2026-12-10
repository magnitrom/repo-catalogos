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
- Catálogo en columnas: categoría, subcategoría y productos, con la selección en la URL (HU-02).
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

### Cambiado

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
