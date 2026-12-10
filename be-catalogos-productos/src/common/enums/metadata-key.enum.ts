/** Claves de metadatos que los decoradores de ruta dejan para el guard de sesión. */
export enum MetadataKey {
  Public = 'auth:public',
  AllowPendingPasswordChange = 'auth:allow-pending-password-change',
  RequiredPermission = 'auth:required-permission',
}
