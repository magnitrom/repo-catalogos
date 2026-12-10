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

### Cambiado

### Corregido

### Seguridad

- El inicio de sesión envía las credenciales en el cuerpo de la petición, no en la URL (HU-03).
- El Front no conoce ni envía el secreto que firma los tokens (HU-03).
- Al vencer la sesión, se vuelve al inicio de sesión con un aviso (HU-03).
- El token no se guarda en el navegador de forma legible; solo rol y nombre para la interfaz
  (HU-03).
- El token nunca va dentro de los datos del producto (HU-02).
- Eliminar pide confirmación y usa el método DELETE; no hay enlaces que borren (HU-02).
- No se versiona ningún archivo `.env`; se parte de `.env.example` (README).
- Las fechas y usuarios de auditoría se muestran de solo lectura y no se envían (HU-02).
- El aviso de UPC repetido viene de la API; el Front no descarga el listado para comprobarlo
  (HU-02).
