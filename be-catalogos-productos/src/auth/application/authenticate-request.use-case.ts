import { TokenStatus, type Permission } from '../../common/enums';
import {
  PasswordChangeRequiredError,
  PermissionDeniedError,
  SessionExpiredError,
  SessionRequiredError,
} from '../domain/auth.errors';
import type { Actor } from '../domain/user';
import type { SessionRepository } from './session-repository.port';
import type { TokenService } from './token-service.port';

export interface AuthenticateInput {
  token: string | undefined;
  /** Permiso que exige la ruta, si exige alguno. */
  permission?: Permission;
  /** Rutas que acepta un usuario con contraseña temporal: `me`, `logout`, `change-password`. */
  allowPendingPasswordChange: boolean;
}

/**
 * Decide si una petición pasa (ADR-018). Orden: sesión válida → contraseña temporal → permiso. El
 * rol y los permisos se leen de la base en cada petición, no del token.
 */
export class AuthenticateRequest {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly tokens: TokenService,
  ) {}

  async execute(input: AuthenticateInput): Promise<Actor> {
    if (!input.token) throw new SessionRequiredError();
    const verification = await this.tokens.verifyAccess(input.token);
    if (verification.status === TokenStatus.Expired) throw new SessionExpiredError();
    if (verification.status !== TokenStatus.Valid || !verification.sessionId) {
      throw new SessionRequiredError();
    }

    const found = await this.sessions.findActor(verification.sessionId, verification.userId ?? 0);
    if (!found || found.revoked || !found.active) throw new SessionRequiredError();

    const { actor } = found;
    if (actor.mustChangePassword && !input.allowPendingPasswordChange) {
      throw new PasswordChangeRequiredError();
    }
    if (input.permission && !actor.permissions.includes(input.permission)) {
      throw new PermissionDeniedError();
    }
    return actor;
  }
}
