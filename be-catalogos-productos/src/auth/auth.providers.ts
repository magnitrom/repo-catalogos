import type { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Clock } from '../common/application/clock.port';
import type { RandomSource } from '../common/application/random-source.port';
import { InjectionToken } from '../common/constants';
import { parseDuration } from '../common/domain/duration';
import { EnvKey } from '../common/enums';
import { CryptoRandomSource } from '../common/infrastructure/crypto-random-source';
import { SystemClock } from '../common/infrastructure/system-clock';
import type { PasswordHasher } from './application/password-hasher.port';
import { ResetPassword } from './application/reset-password.use-case';
import type { SessionRepository } from './application/session-repository.port';
import type { UserRepository } from './application/user-repository.port';
import { BcryptPasswordHasher } from './infrastructure/bcrypt-password-hasher';
import { PrismaSessionRepository } from './infrastructure/prisma-session.repository';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';

/** Adaptadores y `ResetPassword`: lo que comparten la API y el comando de consola. */
export const AUTH_CORE_PROVIDERS: Provider[] = [
  { provide: InjectionToken.UserRepository, useClass: PrismaUserRepository },
  { provide: InjectionToken.SessionRepository, useClass: PrismaSessionRepository },
  { provide: InjectionToken.PasswordHasher, useClass: BcryptPasswordHasher },
  { provide: InjectionToken.Clock, useClass: SystemClock },
  { provide: InjectionToken.RandomSource, useClass: CryptoRandomSource },
  {
    provide: InjectionToken.SessionTtlMs,
    inject: [ConfigService],
    useFactory: (config: ConfigService) =>
      parseDuration(config.getOrThrow<string>(EnvKey.RefreshExpiresIn)),
  },
  {
    provide: ResetPassword,
    inject: [
      InjectionToken.UserRepository,
      InjectionToken.SessionRepository,
      InjectionToken.PasswordHasher,
      InjectionToken.Clock,
      InjectionToken.RandomSource,
    ],
    useFactory: (
      users: UserRepository,
      sessions: SessionRepository,
      hasher: PasswordHasher,
      clock: Clock,
      random: RandomSource,
    ) => new ResetPassword(users, sessions, hasher, clock, random),
  },
];
