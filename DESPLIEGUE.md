# Levantar el Catálogo de Productos UPC en local

Guía paso a paso para dejar funcionando en una máquina de desarrollo la base de datos, la API y el
Front, cargar los datos iniciales y entrar con los usuarios de prueba. Los comandos sirven igual en
PowerShell (Windows), en macOS y en Linux; donde cambian, se indican las dos formas.

## 0. Qué se va a levantar

| Pieza         | Tecnología             | Dirección                  | Cómo corre                   |
| ------------- | ---------------------- | -------------------------- | ---------------------------- |
| Base de datos | PostgreSQL 16          | `localhost:5432`           | Contenedor Docker            |
| API           | NestJS + Prisma        | http://localhost:3000      | `npm run start:dev`          |
| Documentación | OpenAPI (Swagger)      | http://localhost:3000/docs | La sirve la API              |
| Front         | Next.js                | http://localhost:3001      | `npm run dev`                |
| Adminer       | Cliente web de la base | http://localhost:8080      | Contenedor Docker (opcional) |

Se necesitan **tres terminales**: una para los comandos sueltos, otra para la API y otra para el
Front. La API y el Front se quedan corriendo en la suya.

## 1. Requisitos

### 1.1 Programas

| Programa                                  | Versión          | Para comprobarla         |
| ----------------------------------------- | ---------------- | ------------------------ |
| Node.js                                   | 22 LTS o mayor   | `node -v`                |
| npm                                       | La que trae Node | `npm -v`                 |
| Docker Desktop (o Docker Engine en Linux) | Con Compose v2   | `docker compose version` |
| Git                                       | Cualquiera       | `git --version`          |

Docker Desktop tiene que estar **abierto**. Para comprobar que responde:

```bash
docker info --format "{{.ServerVersion}}"
```

Si imprime un error en lugar de una versión, Docker no está corriendo: abrir Docker Desktop y
esperar a que diga «Engine running».

### 1.2 Puertos libres

La aplicación usa 5432, 3000 y 3001 (y 8080 si se levanta Adminer). Comprobar que nadie los ocupa:

```powershell
# Windows (PowerShell)
Get-NetTCPConnection -State Listen -LocalPort 5432,3000,3001 -ErrorAction SilentlyContinue
```

```bash
# macOS / Linux
lsof -nP -iTCP:5432 -iTCP:3000 -iTCP:3001 -sTCP:LISTEN
```

Si no aparece nada, están libres. Lo más común es que el **5432** esté ocupado por un PostgreSQL
instalado en la máquina. En ese caso no hace falta desinstalarlo: en el paso 3 se usa otro puerto.

## 2. Obtener el código

```bash
git clone <url-del-repositorio> catalogo-upc
cd catalogo-upc
```

En la carpeta tienen que estar `be-catalogos-productos/`, `fe-catalogos-productos/`,
`data/productos.csv` y `docker-compose.yml`. Todos los pasos parten de esta carpeta raíz.

## 3. Base de datos

### 3.1 Variables

```bash
cp .env.example .env
```

El archivo trae valores listos para local:

```dotenv
POSTGRES_DB=productos_upc
POSTGRES_USER=prueba
POSTGRES_PASSWORD=prueba123
POSTGRES_PORT=5432
API_PORT=3000
```

`API_PORT` solo se usa si la API corre en un contenedor (paso 4.7). Si en el paso 1.2 el puerto 5432
estaba ocupado, cambiar la última línea por un puerto libre, por ejemplo `POSTGRES_PORT=5434`. Ese
mismo número se usa después en la API (paso 4.1).

### 3.2 Levantar el contenedor

```bash
docker compose up -d
docker compose ps
```

El servicio `db` tiene que aparecer como `(healthy)`. Si dice `(health: starting)`, esperar unos
segundos y repetir `docker compose ps`. La primera vez Docker descarga la imagen de PostgreSQL;
puede tardar un par de minutos.

### 3.3 Adminer (opcional)

Para ver las tablas desde el navegador:

```bash
docker compose --profile tools up -d
```

Abrir http://localhost:8080 y entrar con estos datos:

| Campo      | Valor           |
| ---------- | --------------- |
| Sistema    | PostgreSQL      |
| Servidor   | `db`            |
| Usuario    | `prueba`        |
| Contraseña | `prueba123`     |
| Base       | `productos_upc` |

## 4. API

Referencia completa de la API (variables, autenticación, carga, pruebas):
[be-catalogos-productos/README.md](be-catalogos-productos/README.md).

### 4.1 Variables

```bash
cd be-catalogos-productos
cp .env.example .env
```

Los valores de ejemplo funcionan tal cual en local. Solo hay que revisar dos cosas:

- **`DATABASE_URL`:** el puerto tiene que ser el de `POSTGRES_PORT` (paso 3.1). Con el puerto 5434
  quedaría así:

  ```dotenv
  DATABASE_URL=postgresql://prueba:prueba123@localhost:5434/productos_upc
  ```

- **`COOKIE_SECURE=false` y `CORS_ORIGIN=http://localhost:3001`:** dejarlos así. En local no hay
  HTTPS, y con `Secure` el navegador descartaría la cookie de sesión.

### 4.2 Instalar dependencias

```bash
npm install
```

Al terminar, genera solo el cliente de Prisma (`postinstall`). Si se ve el aviso
`Generated Prisma Client`, salió bien.

### 4.3 Crear las tablas

```bash
npm run db:migrate
```

Aplica las migraciones de `prisma/migrations`. Al final tiene que decir que todas se aplicaron
(`All migrations have been successfully applied`).

### 4.4 Carga inicial

```bash
npm run db:load
```

Lee `data/productos.csv`, aplica la política de importación y muestra un resumen:

| Resultado         | Filas |
| ----------------- | ----- |
| Aceptadas         | 104   |
| Normalizadas      | 3     |
| Con observaciones | 4     |
| Rechazadas        | 9     |
| **Total**         | 120   |

- Quedan 111 productos, 5 categorías y 17 subcategorías.
- El detalle fila por fila queda en `be-catalogos-productos/reports/load-<fecha>.json`.
- También crea los dos usuarios de prueba (paso 6).
- Se puede repetir sin duplicar nada: lo que ya existe no se toca.

### 4.5 Arrancar la API

En la **terminal de la API**:

```bash
cd be-catalogos-productos
npm run start:dev
```

Queda corriendo y se reinicia sola al cambiar el código. Está lista cuando el registro muestra que
la aplicación arrancó (`Nest application successfully started`).

### 4.6 Comprobar la API

Desde la terminal de comandos sueltos:

```bash
curl -s http://localhost:3000/health
```

En Windows PowerShell 5.1, `curl` es otro comando: hay que escribir `curl.exe`.

```powershell
curl.exe -s http://localhost:3000/health
```

La respuesta tiene que ser `{"status":"ok","api":"ok","database":"ok"}`. La documentación
interactiva queda en http://localhost:3000/docs.

### 4.7 Alternativa: la API en un contenedor

En lugar de los pasos 4.2 a 4.5, con el `.env` de la API ya copiado (paso 4.1), desde la raíz:

```bash
docker compose --profile api up -d --build    # aplica las migraciones al arrancar
docker compose ps                             # "api" tiene que aparecer como (healthy)
docker compose exec api npm run db:load:prod  # carga inicial dentro del contenedor
```

Del `.env` de la API toma `JWT_SECRET`, `CORS_ORIGIN` y el resto; la conexión a la base la fija el
compose, así que aquí no hace falta tocar `DATABASE_URL`. El puerto publicado es `API_PORT` (paso
3.1). La comprobación es la misma del paso 4.6.

## 5. Front

Referencia completa del Front (variables, pantallas por rol, arquitectura):
[fe-catalogos-productos/README.md](fe-catalogos-productos/README.md).

### 5.1 Variables

```bash
cd fe-catalogos-productos
cp .env.example .env
```

Los valores de ejemplo son los correctos para local:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_CATALOG_SOURCE=api
NEXT_PUBLIC_IMPORTS_SOURCE=mock
PORT=3001
```

Este archivo se prepara **antes** de arrancar el Front (paso 5.2): Next lee las `NEXT_PUBLIC_` al
iniciar.

`NEXT_PUBLIC_CATALOG_SOURCE` decide de dónde salen catálogo y productos:

- `api` (el valor por defecto): de la base, a través de `/categories` y `/products`.
- `mock`: datos de maquetación con la misma forma del contrato. Sirve para trabajar el Front sin
  esos endpoints.

El catálogo dice arriba cuál de las dos está en uso («Datos de la base» o «Datos de maquetación»).

`NEXT_PUBLIC_IMPORTS_SOURCE` hace lo mismo con la carga masiva:

- `mock` (el valor por defecto): las cargas se simulan en el navegador y se pierden al recargar.
- `api`: usa `/imports` (contrato 1.4). Requiere una API que ya tenga la carga masiva; si
  `GET /imports` con sesión de admin responde 404, esa API todavía no la tiene.

Inicio de sesión, usuarios y roles van siempre contra la API real.

### 5.2 Instalar y arrancar

En la **terminal del Front**:

```bash
cd fe-catalogos-productos
npm install
npm run dev
```

Está listo cuando muestra `Ready` y la dirección http://localhost:3001. La primera visita a cada
pantalla tarda unos segundos más, porque se compila en ese momento.

## 6. Probar la aplicación

Abrir **http://localhost:3001**. Usar siempre `localhost`, no `127.0.0.1`: para el navegador son
sitios distintos y la cookie de sesión no viajaría (ver la sección 9).

| Usuario                | Contraseña    | Rol           | Puede                               |
| ---------------------- | ------------- | ------------- | ----------------------------------- |
| `admin@prueba.local`   | `Admin123!`   | Administrador | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | Gerente       | Solo consultar                      |

Recorrido sugerido:

1. Entrar como administrador. Se llega al **Catálogo**: arriba dice «Datos de la base»; se abre la
   primera categoría con sus subcategorías como pestañas y sus productos.
2. **Productos**:
   - buscar por descripción o UPC;
   - ordenar por una columna y pasar de página;
   - abrir un producto (con su etiqueta de código de barras);
   - crear uno, editarlo y eliminarlo.
3. **Carga masiva**: ver el histórico, abrir un resumen y hacer una carga nueva con
   `data/productos.csv`. Esta sección está maquetada: la carga se simula en el navegador y se pierde
   al recargar (SOL-002).
4. **Usuarios** y **Roles**: crear un usuario con contraseña temporal, cambiarle el rol y crear un
   rol propio.
5. Recargar la página: la sesión se mantiene.
6. Cerrar sesión desde el menú de la cuenta y entrar como gerente: no aparecen las acciones de
   escritura.

Para probar la API sin el Front:

```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"admin@prueba.local\",\"password\":\"Admin123!\"}"
```

En PowerShell 5.1, usar `curl.exe` y escribir el comando en una sola línea. La respuesta debe ser
`200` con dos cabeceras `Set-Cookie`.

## 7. Modo producción en local (opcional)

Sirve para probar las versiones compiladas, más rápidas y sin recarga automática. Primero detener
`start:dev` y `dev` con `Ctrl + C`; después:

```bash
# Terminal de la API
cd be-catalogos-productos
npm run build
npm run start:prod
```

```bash
# Terminal del Front
cd fe-catalogos-productos
npm run build
npm run start
```

En este modo, las variables `NEXT_PUBLIC_` del Front quedan fijas al compilar. Si se cambia alguna,
hay que repetir `npm run build`.

## 8. Uso diario

### 8.1 Detener

1. `Ctrl + C` en la terminal de la API y en la del Front.
2. En la raíz, `docker compose stop`. Los datos se conservan.

### 8.2 Volver a levantar

```bash
docker compose start                                  # raíz
cd be-catalogos-productos && npm run start:dev        # terminal de la API
cd fe-catalogos-productos && npm run dev              # terminal del Front
```

No hace falta repetir la instalación, las migraciones ni la carga.

### 8.3 Después de traer cambios del repositorio

```bash
git pull
cd be-catalogos-productos && npm install && npm run db:migrate
cd ../fe-catalogos-productos && npm install
```

Después, reiniciar la API y el Front.

### 8.4 Empezar con la base vacía

```bash
docker compose down -v                    # borra el contenedor y sus datos
docker compose up -d
cd be-catalogos-productos
npm run db:migrate
npm run db:load
```

### 8.5 Recuperar el acceso de un usuario

Si se olvida una contraseña, ejecutar en `be-catalogos-productos`:

```bash
npm run user:reset-password -- admin@prueba.local
```

Muestra una contraseña temporal. Al entrar con ella, el Front pide elegir una nueva.

## 9. Problemas frecuentes

| Síntoma                                                                                   | Causa                                                                             | Qué hacer                                                                                                                                  |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `P1000: Authentication failed` en `db:migrate` o al arrancar la API                       | Otro PostgreSQL de la máquina responde en el 5432 y no conoce al usuario `prueba` | Usar otro puerto: `POSTGRES_PORT=5434` en `.env` de la raíz, `docker compose up -d` y el mismo puerto en `DATABASE_URL` (pasos 3.1 y 4.1). |
| `Can't reach database server`                                                             | El contenedor no está levantado o el puerto no coincide                           | `docker compose ps`; comparar `POSTGRES_PORT` con el puerto de `DATABASE_URL`.                                                             |
| `docker compose` falla con `error during connect` o `Cannot connect to the Docker daemon` | Docker Desktop está cerrado                                                       | Abrirlo, esperar «Engine running» y repetir.                                                                                               |
| `db` queda `(unhealthy)`                                                                  | La base no terminó de iniciar o tiene un volumen viejo                            | `docker compose logs db`. Si los datos no importan, empezar de cero (8.4).                                                                 |
| `relation "..." does not exist`                                                           | Faltan las migraciones                                                            | `npm run db:migrate` en `be-catalogos-productos`.                                                                                          |
| `EADDRINUSE: address already in use :::3000` (o `:3001`)                                  | Quedó un proceso anterior corriendo                                               | Cerrarlo. En Windows: `Get-NetTCPConnection -LocalPort 3000` muestra el `OwningProcess`, y `Stop-Process -Id <número>` lo detiene.         |
| El login responde bien, pero al recargar vuelve a pedir la sesión                         | Se abrió el Front en `127.0.0.1`, o `COOKIE_SECURE=true` sin HTTPS                | Abrir http://localhost:3001 y dejar `COOKIE_SECURE=false` en la API.                                                                       |
| Error de CORS en la consola del navegador                                                 | `CORS_ORIGIN` de la API no coincide con la dirección del Front                    | Tiene que ser exactamente `http://localhost:3001`. Reiniciar la API después de cambiarlo.                                                  |
| El Front no ve la API («No se pudo conectar»)                                             | La API está detenida o `NEXT_PUBLIC_API_URL` apunta a otro lado                   | Comprobar `/health` (4.6). Si se cambió la variable, reiniciar `npm run dev`.                                                              |
| Cambié una variable del Front y no tomó efecto                                            | Next lee las `NEXT_PUBLIC_` al arrancar (y al compilar, en modo producción)       | Reiniciar `npm run dev`, o `npm run build` en modo producción.                                                                             |
| Catálogo y productos no cambian al editar en la base                                      | Usan datos de maquetación (`NEXT_PUBLIC_CATALOG_SOURCE=mock`)                     | Poner `api` y volver a arrancar el Front (o compilar, en modo producción).                                                                 |

Para cambiar el puerto del Front, hay que tocar tres cosas: arrancarlo con `npx next dev -p 3002`,
porque el script fija el 3001; poner `CORS_ORIGIN=http://localhost:3002` en la API; y reiniciar la
API.
