# 005 · Commits, raíz del repositorio y estructura de los proyectos

- **Fecha:** 2026-12-09
- **Fase:** Inicio de la implementación
- **Proyectos:** API y Front

## Prompt (literal)

> Realiza el commit en las tareas realizadas donde cada mensaje será claro y conciso y seguirá el
> standar de la gobernanza, realizaremos esto al finalizar cada tarea previa mi autorizacion no se
> subirá, elminara ni cambiará nada en el repositorio remoto, adicional creá el README general,
> copiá docker-compose y .env.example a la raíz, inicia con la creación de la estructura del
> proyecto en base al documeno de gobernanza

## Qué hizo la IA

1. Creó la rama `feature/gobernanza` y diez commits con Conventional Commits y alcance (`docs(be)`,
   `docs(fe)`, `docs(ia)`, `docs`, `chore`), uno por bloque de trabajo, sin tocar el remoto.
2. Raíz: README general con el orden BD → API → carga → Front, `docker-compose.yml` y
   `data/productos.csv` copiados tal cual del paquete, `.env.example` reducido a las variables de la
   base (la API y el Front tienen el suyo), `.gitignore` y `.gitattributes` (`eol=lf`).
3. API: esqueleto generado con `@nestjs/cli` (modo estricto, npm) y ajustado a la gobernanza:
   versiones exactas, `save-exact`, `noUncheckedIndexedAccess`, Prettier (100 columnas, comillas
   simples, LF), `lint` sin warnings, `.env.example` con las variables de la sección 4.6, carpetas
   `src/{auth,products,load}/{domain,application,infrastructure,interfaces/{http,cli}}`,
   `src/{catalog,health,common,config}` y `prisma/`. Lint, build y pruebas en verde.
4. Front: esqueleto generado con `create-next-app` (App Router, TypeScript, ESLint, sin Tailwind,
   sin `src/`) y ajustado: versiones exactas, puerto 3001, Prettier, `noUncheckedIndexedAccess`,
   `.env.example` con `NEXT_PUBLIC_API_URL` y `PORT`, carpetas `app/{login,products/...}`,
   `components/{ui,products}`, `lib/{api,contracts,session,validation}` y `hooks/`. Lint y build en
   verde.

## Qué se hizo con la respuesta

Pendiente de revisión de la persona. Decisiones tomadas por la IA en esta tarea: ver
`decisiones.md`, filas 8 a 11.
