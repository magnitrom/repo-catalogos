import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Clock } from '../../common/application/clock.port';
import {
  AuthSettings,
  InjectionToken,
  JWT_ALGORITHM,
  REFRESH_TOKEN_HASH_ALGORITHM,
} from '../../common/constants';
import { TokenStatus } from '../../common/enums';
import type { AccessVerification, TokenService } from '../application/token-service.port';

interface AccessClaims {
  sub: number;
  sid: string;
  exp: number;
}

const MS_PER_SECOND = 1_000;
const HEX = 'hex';
const BASE64URL = 'base64url';

/**
 * JWT HS256 con el secreto y la vida configurados en `JwtModule` (ADR-002). El vencimiento se
 * evalúa con el `Clock` de la aplicación y se distingue de una firma inválida: un token vencido
 * todavía identifica su sesión para cerrarla.
 */
@Injectable()
export class JwtTokenService implements TokenService {
  constructor(
    private readonly jwt: JwtService,
    @Inject(InjectionToken.Clock) private readonly clock: Clock,
  ) {}

  signAccess(claims: { userId: number; sessionId: string }): Promise<string> {
    return this.jwt.signAsync({ sub: claims.userId, sid: claims.sessionId });
  }

  async verifyAccess(token: string): Promise<AccessVerification> {
    let claims: AccessClaims;
    try {
      claims = await this.jwt.verifyAsync<AccessClaims>(token, {
        algorithms: [JWT_ALGORITHM],
        ignoreExpiration: true,
      });
    } catch {
      return { status: TokenStatus.Invalid };
    }
    if (typeof claims.sub !== 'number' || typeof claims.sid !== 'string') {
      return { status: TokenStatus.Invalid };
    }
    const expired = claims.exp * MS_PER_SECOND <= this.clock.now().getTime();
    return {
      status: expired ? TokenStatus.Expired : TokenStatus.Valid,
      userId: claims.sub,
      sessionId: claims.sid,
    };
  }

  newRefreshToken(): { token: string; hash: string } {
    const token = randomBytes(AuthSettings.RefreshTokenBytes).toString(BASE64URL);
    return { token, hash: this.hashRefreshToken(token) };
  }

  hashRefreshToken(token: string): string {
    return createHash(REFRESH_TOKEN_HASH_ALGORITHM).update(token).digest(HEX);
  }
}
