/** Resultado de una fila en la carga inicial (ADR-017). Precedencia: Rechazado > Observaciones > Normalizado > Aceptado. */
export enum ImportOutcome {
  Accepted = 'accepted',
  Normalized = 'normalized',
  AcceptedWithObservations = 'accepted_with_observations',
  Rejected = 'rejected',
}
