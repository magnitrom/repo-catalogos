# Plan FE-001 · Línea gráfica y pantallas del Front

- **Fecha:** 2026-12-09
- **Proyecto:** Front
- **Estado:** mock aprobado por la persona; maquetación hecha con datos de maquetación (D-10)

## 1. Intención

Quien usa la aplicación da de alta y consulta productos de supermercado identificados por su UPC. La
interfaz toma su lenguaje de ese mundo y no de un panel genérico: la etiqueta de góndola, el código
de barras y el pasillo. El trabajo frecuente es encontrar un producto y corregirlo, así que todo
apunta a llegar rápido y a no equivocarse de código.

## 2. Línea gráfica

| Elemento   | Decisión                                                                                                                | Por qué                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Color base | Tinta `#1a2138` para texto y barra lateral, papel `#f2f4f7` de fondo, superficie blanca                                 | Contraste alto y sobrio para trabajo de horas.                                               |
| Señal      | Amarillo `#ffd23f`, solo para lo activo y la franja de la etiqueta                                                      | Es el amarillo de la etiqueta de precio; usado poco, marca dónde estás.                      |
| Pasillos   | Un color por categoría (BEB azul, LAC violeta, SNK naranja, LIM verde, PAN ocre) en el chip y en el borde de la columna | Se reconoce la categoría antes de leerla. Nunca va solo: siempre acompaña al código.         |
| Tipografía | Archivo con eje de ancho, servida con `next/font`; cifras tabulares en UPC y fechas                                     | Una sola familia con carácter; el ancho condensado da títulos firmes sin otra fuente.        |
| Código UPC | Agrupado 1-5-5-1 en pantalla; código de barras UPC-A real en SVG, dibujado desde los patrones L y R                     | El agrupado se lee y se dicta sin errores; el código de barras deja ver si un dígito cambió. |
| Foco       | Contorno de 2 px de un solo color con separación de 2 px: tinta sobre fondos claros, amarillo sobre la barra lateral    | El amarillo sobre blanco no llega a 3:1; un solo color por fondo cumple y no distrae.        |
| Movimiento | Solo en respuesta a una acción (abrir menú, contraer barra, aviso); se apaga con `prefers-reduced-motion`               | Una herramienta de trabajo no anima por adorno.                                              |

## 3. Marco de la aplicación

```
┌──────────────┬──────────────────────────────────────────────────┐
│ ▣ Catálogo   │ [ Buscar por descripción o UPC   / ]   (A) admin ▾│
│              ├──────────────────────────────────────────────────┤
│ ▸ Catálogo   │ Migas                                             │
│ ▸ Productos  │ Título                               [Acción]    │
│ ▸ Usuarios   │ Contenido                                         │
│              │                                                   │
│ [«]          │                                                   │
└──────────────┴──────────────────────────────────────────────────┘
```

- **Barra lateral** solo de navegación, contraíble a iconos. La preferencia se guarda (D-11).
- **Encabezado** con el buscador y el menú de usuario. El botón muestra nombre y dominio; el menú
  muestra solo lo que el botón no dice: rol y «Cerrar sesión».
- **Móvil (375 px):** sin barra lateral; barra inferior con tres destinos y buscador a todo el
  ancho.
- Los destinos se filtran por permiso: el manager no ve «Usuarios».

## 4. Pantallas

| Pantalla       | Ruta                          | Contenido                                                                                     |
| -------------- | ----------------------------- | --------------------------------------------------------------------------------------------- |
| Inicio sesión  | `/login`                      | Usuario y contraseña, mostrar u ocultar, aviso de sesión vencida, vuelta a la ruta pedida.    |
| Catálogo       | `/catalog`                    | Tres columnas: categoría → subcategoría → productos. Selección en la URL; en móvil, un nivel. |
| Productos      | `/products`                   | Tabla desde `lg`, tarjetas debajo. Búsqueda local por `?q=` (D-12). Acciones según permiso.   |
| Detalle        | `/products/[id]`              | Datos, etiqueta de góndola con código de barras, registro de alta y modificación.             |
| Alta y edición | `/products/new`, `/[id]/edit` | Formulario con vista previa de la etiqueta; la subcategoría depende de la categoría.          |
| Usuarios       | `/users`                      | Rol, permisos y alta; restablecer contraseña con confirmación y la temporal mostrada una vez. |

Cada pantalla tiene sus estados: cargando (esqueleto que reserva el espacio), vacío con la acción
siguiente, error con código de seguimiento y reintento, y sin permiso.

## 5. Reglas de interacción

- Eliminar y restablecer piden confirmación en un `<dialog>` nativo con el foco en «Cancelar».
- El UPC repetido lo informa la API (409) y se muestra debajo del campo; el Front no descarga el
  listado para comprobarlo.
- La auditoría se ve de solo lectura y nunca se envía.
- Los errores de campo de la API (400) se colocan en su campo; el resto va en un aviso.

## 6. Estructura del código

Diseño atómico (D-08): `atoms` (botón, campo, chips, icono) → `molecules` (campo con etiqueta,
aviso, estados, código de barras, encabezado de página) → `organisms` (barra lateral, encabezado,
menú de usuario, diálogo, avisos, marco) → `components/<dominio>` → `app/(auth)` y `app/(app)`. Los
datos entran por `lib/api`, que hoy responde con datos de maquetación con la misma firma y los
mismos errores del contrato (D-10); conectar la API real solo cambia ese módulo.

## 7. Pendiente al conectar la API

- Reemplazar `lib/api/fixtures*.ts` por `fetch` con `credentials: 'include'`, refresh y salida al
  login en 401.
- `GET /users` y el permiso `users:read` en la semilla de la API (ADR-018).
- Pruebas de componentes y de flujo (HU-E1).
