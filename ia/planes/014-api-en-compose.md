# Plan 014 · La API en el compose con `/health` como healthcheck

**Proyecto:** API y raíz · **Rama:** `feature/cierre-entrega` · **Tipo:** cambio chico (diseño y
plan en uno).

## Intención

El enunciado cuenta como extra «endpoint `/health` usado como healthcheck en compose». La decisión
D-08 (diseño 004) dejó la API fuera del compose para no tocar el archivo recibido; con eso el extra
no se cumplía.

## Enfoques

| Enfoque                                      | Veredicto                                                          |
| -------------------------------------------- | ------------------------------------------------------------------ |
| A. Servicio `api` en el perfil `api`         | **Elegido.** `docker compose up -d` sigue levantando solo la base. |
| B. Servicio `api` siempre activo             | Descartado: choca con `npm run start:dev` en el puerto 3000.       |
| C. Compose aparte (`docker-compose.api.yml`) | Descartado: dos archivos y `-f` en cada comando.                   |

## Lo decidido

- `be-catalogos-productos/Dockerfile` en dos etapas sobre `node:22-alpine` (la versión del README):
  `npm ci` (genera el cliente de Prisma) y `npm run build`; la imagen final corre como `node`, no
  root. Conserva las dependencias de desarrollo porque `prisma migrate deploy` corre al arrancar.
- Servicio `api`: `depends_on` la base `service_healthy`; `env_file` el `.env` de la API (opcional);
  `DATABASE_URL` apunta a `db:5432` y `CSV_PATH` a `/data/productos.csv` (montado de solo lectura).
- Healthcheck: `wget` a `http://127.0.0.1:3000/health` cada 10 s, 30 s de gracia al arrancar.
  `/health` responde 503 si la base no contesta, así el contenedor pasa a `unhealthy`.
- Carga inicial dentro del contenedor: `npm run db:load:prod` (la CLI compilada en `dist/`).
- `API_PORT` en el `.env` de la raíz cambia el puerto publicado.
- El estilo del archivo recibido (comillas dobles) se conserva aunque Prettier de la raíz pida
  simples: el original ya no pasaba el chequeo.

## Verificación

Proyecto de compose aparte y puertos libres, sin tocar la base de desarrollo: la imagen construye,
las migraciones se aplican al arrancar, el servicio pasa a `healthy`, la carga desde el contenedor
inserta 111 productos y el login y `GET /products` responden.
