# Catálogo de Productos UPC

Prueba técnica full-stack: una API en NestJS y un Front en Next.js sobre PostgreSQL, que cargan un
catálogo de productos desde un CSV y permiten consultarlo y administrarlo con dos roles.

| Carpeta                   | Qué es                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------ |
| `be-catalogos-productos/` | API (NestJS, Prisma). [README](be-catalogos-productos/README.md)                     |
| `fe-catalogos-productos/` | Front (Next.js, App Router). [README](fe-catalogos-productos/README.md)              |
| `data/productos.csv`      | Datos de la carga inicial, tal como se recibieron                                    |
| `docker-compose.yml`      | PostgreSQL 16 tal como se recibió; API (perfil `api`) y Adminer opcionales           |
| `ia/`                     | Uso de inteligencia artificial: prompts, planes y decisiones. [README](ia/README.md) |
| `CONTEXT.md`              | Glosario: UPC, categoría, subcategoría, carga inicial, roles, auditoría              |
| `DESPLIEGUE.md`           | Levantar todo en local paso a paso, con problemas frecuentes. [Guía](DESPLIEGUE.md)  |

Reglas de trabajo en `docs/GOVERNANCE.md` de cada proyecto. Diferencias respecto al enunciado, con
su justificación y cómo probarlas, en `docs/adr/` y en la tabla «Diferencias con el enunciado» del
README de cada proyecto.

## Requisitos

- Node.js 22 LTS y npm.
- Docker Desktop o Docker Engine con Compose v2.
- Puertos libres: 5432 (PostgreSQL), 3000 (API), 3001 (Front) y 8080 (Adminer, opcional).

## Levantar todo, en orden

Resumen de los pasos. La [guía local](DESPLIEGUE.md) los explica uno por uno, con cómo comprobar
cada paso y los problemas frecuentes.

### 1. Base de datos

```bash
cp .env.example .env
docker compose up -d
docker compose ps            # el servicio "db" debe aparecer como (healthy)
```

Si el puerto 5432 ya está ocupado, cambiá `POSTGRES_PORT` en `.env` y usá ese puerto en la
`DATABASE_URL` de la API.

Adminer (cliente web, opcional): `docker compose --profile tools up -d` y abrir
http://localhost:8080 (sistema PostgreSQL, servidor `db`, usuario `prueba`, contraseña `prueba123`,
base `productos_upc`).

### 2. API

Detalle de la API (variables, autenticación, carga, pruebas):
[README de la API](be-catalogos-productos/README.md).

```bash
cd be-catalogos-productos
cp .env.example .env
npm install
npm run db:migrate
npm run start:dev            # http://localhost:3000 · OpenAPI en http://localhost:3000/docs
```

**Alternativa en contenedor:** en lugar de `npm install` y `start:dev`, con el `.env` de la API ya
copiado, desde la raíz:

```bash
docker compose --profile api up -d --build   # migra al arrancar; /health es su healthcheck
docker compose ps                            # "api" (healthy)
docker compose exec api npm run db:load:prod # reemplaza el paso 3
```

`API_PORT` en el `.env` de la raíz cambia el puerto publicado (3000 por defecto).

### 3. Carga inicial

```bash
cd be-catalogos-productos
npm run db:load              # muestra el resumen y deja el detalle en reports/
```

Se puede repetir sin duplicar datos. Crea los dos usuarios de prueba.

### 4. Front

Detalle del Front (variables, pantallas por rol, arquitectura):
[README del Front](fe-catalogos-productos/README.md).

```bash
cd fe-catalogos-productos
cp .env.example .env
npm install
npm run dev                  # http://localhost:3001
```

## Credenciales de prueba

| Usuario                | Contraseña    | Rol     | Permisos                            |
| ---------------------- | ------------- | ------- | ----------------------------------- |
| `admin@prueba.local`   | `Admin123!`   | admin   | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar                      |

Ejemplo de login:

```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'
```

## Estado

- **API:** HU-01 a HU-04 completas: carga inicial con reporte, productos y catálogo, autenticación
  con sesiones y permisos por rol, manager de solo consulta. Los listados se buscan, filtran,
  ordenan y paginan en la API (contrato 1.3 en `be-catalogos-productos/docs/CONTRACT.md`).
- **Front:** en integración con la API; su CHANGELOG indica qué pantallas están disponibles.

## Reiniciar desde cero

```bash
docker compose down -v       # elimina el contenedor y los datos
```
