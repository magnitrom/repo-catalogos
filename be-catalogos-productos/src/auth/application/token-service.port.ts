import type { TokenStatus } from '../../common/enums';

export interface AccessVerification {
  status: TokenStatus;
  /** Presentes si la firma es válida, aunque el token haya vencido. */
  userId?: number;
  sessionId?: string;
}

/** Firma y verificación de tokens (ADR-002: el secreto solo vive en el adaptador). */
export interface TokenService {
  signAccess(claims: { userId: number; sessionId: string }): Promise<string>;
  verifyAccess(token: string): Promise<AccessVerification>;
  /** Refresh token opaco y su hash, que es lo único que se guarda. */
  newRefreshToken(): { token: string; hash: string };
  hashRefreshToken(token: string): string;
}
