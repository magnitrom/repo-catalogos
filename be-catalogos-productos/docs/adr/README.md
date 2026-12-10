# Registro de decisiones de arquitectura (API)

Cada desvío del enunciado o decisión relevante se documenta como ADR: enunciado, decisión, por qué,
consecuencias y cómo se comprueba. Un ADR no se edita: se agrega otro que lo reemplaza.

| ADR                                                      | Decisión                                                       |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| [ADR-001](ADR-001-login-por-post.md)                     | Login por POST con credenciales en el body                     |
| [ADR-002](ADR-002-secreto-jwt-solo-en-api.md)            | El secreto JWT vive solo en la API                             |
| [ADR-003](ADR-003-token-con-expiracion.md)               | El token expira · **Reemplazada por ADR-019**                  |
| [ADR-004](ADR-004-token-en-cookie-httponly.md)           | Token en cookie httpOnly                                       |
| [ADR-005](ADR-005-token-en-cookie-o-bearer.md)           | Ningún token viaja en el body                                  |
| [ADR-006](ADR-006-contrasenas-con-hash.md)               | Contraseñas con hash bcrypt                                    |
| [ADR-007](ADR-007-login-invalido-mensaje-unico.md)       | Un solo mensaje para login inválido                            |
| [ADR-008](ADR-008-errores-sin-detalle-interno.md)        | Errores inesperados sin detalle interno                        |
| [ADR-009](ADR-009-cors-restringido.md)                   | CORS restringido al origen del Front                           |
| [ADR-010](ADR-010-eliminar-con-delete.md)                | Eliminar con DELETE                                            |
| [ADR-011](ADR-011-env-no-versionado.md)                  | .env fuera del repositorio                                     |
| [ADR-012](ADR-012-carga-solo-por-cli.md)                 | Carga inicial solo por comando                                 |
| [ADR-013](ADR-013-upccode-como-texto.md)                 | UpcCode como texto de 12 dígitos                               |
| [ADR-014](ADR-014-auditoria-desde-el-servidor.md)        | Auditoría fijada por el servidor · **Reemplazada por ADR-022** |
| [ADR-015](ADR-015-unicidad-upc-en-la-api.md)             | Unicidad del UPC garantizada por la API                        |
| [ADR-016](ADR-016-carga-con-cuarentena.md)               | Carga del CSV con cuarentena                                   |
| [ADR-017](ADR-017-politica-de-importacion.md)            | Política de importación del CSV                                |
| [ADR-018](ADR-018-rbac-en-base.md)                       | Roles y permisos en la base, leídos en cada petición           |
| [ADR-019](ADR-019-sesiones-con-refresh-rotado.md)        | Access corto y sesiones con refresh rotado                     |
| [ADR-020](ADR-020-restablecer-con-cambio-obligatorio.md) | Restablecer con temporal de cambio obligatorio                 |
| [ADR-021](ADR-021-upc-no-se-edita.md)                    | El UPC no se edita                                             |
| [ADR-022](ADR-022-auditoria-enviada-se-rechaza.md)       | La auditoría la fija el servidor; enviarla es 400              |
| [ADR-023](ADR-023-carga-masiva-por-la-web.md)            | Carga masiva por la web, con sesión y permiso de admin         |
