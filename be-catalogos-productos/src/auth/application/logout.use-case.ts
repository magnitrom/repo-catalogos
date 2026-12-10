import type { Clock } from '../../common/application/clock.port';
import { TokenStatus } from '../../common/enums';
import type { SessionRepository } from './session-repository.port';
import type { TokenService } from './token-service.port';

/**
 * Cierra la sesión del access token, aunque haya vencido: su firma prueba de qué sesión se trata.
 * Sin token o con uno inválido no hace nada; el controlador borra las cookies igual.
 */
export class Logout {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
  ) {}

  async execute(accessToken: string | undefined): Promise<void> {
    if (!accessToken) return;
    const verification = await this.tokens.verifyAccess(accessToken);
    if (verification.status === TokenStatus.Invalid || !verification.sessionId) return;
    await this.sessions.revokeSession(verification.sessionId, this.clock.now());
  }
}
