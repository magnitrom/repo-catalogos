/** Resultado de verificar un access token. */
export enum TokenStatus {
  Valid = 'valid',
  /** Firma válida pero vencido: el `sid` sigue siendo confiable para cerrar la sesión. */
  Expired = 'expired',
  Invalid = 'invalid',
}
