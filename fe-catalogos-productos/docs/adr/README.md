# Registro de decisiones de arquitectura (Front)

Cada desvío del enunciado o decisión relevante se documenta como ADR: enunciado, decisión, por qué,
consecuencias y cómo se comprueba. Un ADR no se edita: se agrega otro que lo reemplaza.

| ADR                                                      | Decisión                                                       |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| [ADR-001](ADR-001-login-por-post.md)                     | Login por POST con credenciales en el body                     |
| [ADR-002](ADR-002-secreto-jwt-solo-en-api.md)            | El secreto JWT vive solo en la API                             |
| [ADR-003](ADR-003-token-con-expiracion.md)               | El token expira · **Reemplazada por ADR-019**                  |
| [ADR-004](ADR-004-token-en-cookie-httponly.md)           | Token en cookie httpOnly                                       |
| [ADR-005](ADR-005-token-en-cookie-o-bearer.md)           | Ningún token viaja en el body                                  |
| [ADR-010](ADR-010-eliminar-con-delete.md)                | Eliminar con DELETE                                            |
| [ADR-011](ADR-011-env-no-versionado.md)                  | .env fuera del repositorio                                     |
| [ADR-014](ADR-014-auditoria-desde-el-servidor.md)        | Auditoría fijada por el servidor · **Reemplazada por ADR-022** |
| [ADR-015](ADR-015-unicidad-upc-en-la-api.md)             | Unicidad del UPC garantizada por la API                        |
| [ADR-019](ADR-019-sesiones-con-refresh-rotado.md)        | Access corto y sesiones con refresh rotado                     |
| [ADR-020](ADR-020-restablecer-con-cambio-obligatorio.md) | Restablecer con temporal de cambio obligatorio                 |
| [ADR-021](ADR-021-upc-no-se-edita.md)                    | El UPC no se edita                                             |
| [ADR-022](ADR-022-auditoria-enviada-se-rechaza.md)       | La auditoría la fija el servidor; enviarla es 400              |
