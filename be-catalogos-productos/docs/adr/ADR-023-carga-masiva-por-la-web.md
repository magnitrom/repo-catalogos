# ADR-023 · Carga masiva por la web, con sesión y permiso de admin

**Fecha:** 2026-12-10 · **Estado:** Aceptada · **Proyectos:** Ambos · **HU:** HU-01 · **Complementa
a:** ADR-012

## Contexto

ADR-012 dejó la carga solo por consola porque un `POST /load` público permitiría a cualquiera
dispararla. El Front pidió (SOL-002) subir un CSV desde la web, elegir qué columna llena cada campo,
ver el avance y revisar el resultado fila por fila, con la misma política de importación
(ADR-016, ADR-017).

## Decisión

- La carga inicial sigue siendo `npm run db:load`: crea los usuarios, así que no hay con quién
  autenticarse antes. `POST /load` sigue sin existir.
- Se agrega la carga por la web en `/imports`, siempre con sesión y con los permisos
  `imports:create` e `imports:read`, exclusivos de admin.
- Las dos entradas usan el mismo motor (`ImportEngine`): misma política, mismos duplicados, misma
  transacción. Las dos quedan en el histórico (`imports`, `import_rows`) con `source: cli | web`.
- `POST /imports` valida archivo y mapeo, registra la carga y responde 202; la carga sigue en
  segundo plano dentro de la API. El avance vive en memoria; el resultado, en la base.
- Una sola carga en proceso a la vez: la garantiza el índice único parcial `uq_imports_processing`
  (409 para la segunda).

## Por qué

- Un solo motor evita que la consola y la web clasifiquen distinto la misma fila.
- El 202 con avance es lo que el Front necesita para un archivo de miles de filas sin retener la
  conexión; una cola externa (Redis) sería un servicio más para este volumen.
- Dos cargas simultáneas competirían por los mismos UPC; el índice lo impide sin carreras.

## Consecuencias

- Si la API se reinicia a mitad de una carga, al arrancar esa carga pasa a `failed` y no guarda
  nada (la transacción no llegó a confirmarse).
- El avance vive en un proceso: con varias instancias habría que moverlo a la base.
- `usersInserted` de una carga por la web suele ser `[]`: son los usuarios de prueba que siembra la
  carga, y ya existen.

## Petición equivalente

```bash
curl -i -b c.txt -F file=@../data/productos.csv http://localhost:3000/imports   # 202
curl -s -b c.txt http://localhost:3000/imports/1/progress
curl -i -X POST http://localhost:3000/load                                      # 404
```
