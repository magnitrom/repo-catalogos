import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Clock } from '../common/application/clock.port';
import { AuthSettings, InjectionToken, JWT_ALGORITHM } from '../common/constants';
import { parseDuration } from '../common/domain/duration';
import { EnvKey } from '../common/enums';
import { AuthenticateRequest } from './application/authenticate-request.use-case';
import { ChangePassword } from './application/change-password.use-case';
import { Login } from './application/login.use-case';
import { Logout } from './application/logout.use-case';
import type { PasswordHasher } from './application/password-hasher.port';
import { RefreshSession } from './application/refresh-session.use-case';
import type { SessionRepository } from './application/session-repository.port';
import type { TokenService } from './application/token-service.port';
import type { UserRepository } from './application/user-repository.port';
import { AUTH_CORE_PROVIDERS } from './auth.providers';
import { JwtTokenService } from './infrastructure/jwt-token.service';
import { AuthCookies } from './interfaces/http/auth-cookies';
import { AuthController } from './interfaces/http/auth.controller';
import { SessionGuard } from './interfaces/http/session.guard';

const MS_PER_SECOND = 1_000;
const {
  UserRepository: U,
  SessionRepository: S,
  TokenService: T,
  PasswordHasher: H,
  Clock: C,
} = InjectionToken;

/** Autenticación, sesiones y RBAC (HU-03). Registra el guard de sesión para toda la API. */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>(EnvKey.JwtSecret),
        signOptions: {
          algorithm: JWT_ALGORITHM,
          expiresIn: parseDuration(config.getOrThrow<string>(EnvKey.JwtExpiresIn)) / MS_PER_SECOND,
        },
      }),
    }),
    ThrottlerModule.forRoot([
      { ttl: AuthSettings.LoginThrottle.ttlMs, limit: AuthSettings.LoginThrottle.limit },
    ]),
  ],
  controllers: [AuthController],
  providers: [
    ...AUTH_CORE_PROVIDERS,
    { provide: T, useClass: JwtTokenService },
    AuthCookies,
    {
      provide: Login,
      inject: [U, S, T, H, C, InjectionToken.SessionTtlMs],
      useFactory: (
        users: UserRepository,
        sessions: SessionRepository,
        tokens: TokenService,
        hasher: PasswordHasher,
        clock: Clock,
        ttl: number,
      ) => new Login(users, sessions, tokens, hasher, clock, ttl),
    },
    {
      provide: RefreshSession,
      inject: [U, S, T, C],
      useFactory: (u: UserRepository, s: SessionRepository, t: TokenService, c: Clock) =>
        new RefreshSession(u, s, t, c),
    },
    {
      provide: Logout,
      inject: [S, T, C],
      useFactory: (s: SessionRepository, t: TokenService, c: Clock) => new Logout(s, t, c),
    },
    {
      provide: AuthenticateRequest,
      inject: [S, T],
      useFactory: (s: SessionRepository, t: TokenService) => new AuthenticateRequest(s, t),
    },
    {
      provide: ChangePassword,
      inject: [U, S, H, C],
      useFactory: (u: UserRepository, s: SessionRepository, h: PasswordHasher, c: Clock) =>
        new ChangePassword(u, s, h, c),
    },
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
  exports: [
    InjectionToken.SessionRepository,
    InjectionToken.PasswordHasher,
    InjectionToken.Clock,
    InjectionToken.RandomSource,
  ],
})
export class AuthModule {}
