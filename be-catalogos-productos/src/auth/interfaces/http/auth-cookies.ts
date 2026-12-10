import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import type { Clock } from '../../../common/application/clock.port';
import { AuthSettings, InjectionToken } from '../../../common/constants';
import { CookieName, EnvKey } from '../../../common/enums';
import type { IssuedSession } from '../../application/issued-session';

const MS_PER_SECOND = 1_000;
const SAME_SITE_STRICT = 'strict';

/**
 * Cookies de sesión (ADR-004, ADR-019). Las dos duran lo que le queda a la sesión: la de access
 * sigue viajando con el JWT vencido para que logout encuentre la sesión y el Front reciba «La
 * sesión expiró».
 */
@Injectable()
export class AuthCookies {
  constructor(
    private readonly config: ConfigService,
    @Inject(InjectionToken.Clock) private readonly clock: Clock,
  ) {}

  write(res: Response, session: IssuedSession): void {
    const remainingMs = session.expiresAt.getTime() - this.clock.now().getTime();
    const maxAge = Math.round(remainingMs / MS_PER_SECOND) * MS_PER_SECOND;
    res.cookie(CookieName.Access, session.accessToken, {
      ...this.base(AuthSettings.AccessCookiePath),
      maxAge,
    });
    res.cookie(CookieName.Refresh, session.refreshToken, {
      ...this.base(AuthSettings.RefreshCookiePath),
      maxAge,
    });
  }

  clear(res: Response): void {
    res.clearCookie(CookieName.Access, this.base(AuthSettings.AccessCookiePath));
    res.clearCookie(CookieName.Refresh, this.base(AuthSettings.RefreshCookiePath));
  }

  private base(path: string): CookieOptions {
    return {
      httpOnly: true,
      sameSite: SAME_SITE_STRICT,
      secure: this.config.getOrThrow<boolean>(EnvKey.CookieSecure),
      path,
    };
  }
}
