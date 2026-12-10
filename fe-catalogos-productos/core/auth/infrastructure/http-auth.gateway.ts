import { ApiRoute } from '@/common/constants';
import type { HttpClient } from '@/core/shared/infrastructure/http-client';
import type { AuthGateway } from '../application/auth.gateway';
import type { Credentials, PasswordChange, User } from '../domain/user';

/** Respuesta de login y refresh. `accessToken` es para clientes sin cookies: el Front lo ignora. */
interface SessionResponse {
  accessToken: string;
  user: User;
}

/** Adaptador HTTP de la autenticación (contrato, sección 5.1). */
export class HttpAuthGateway implements AuthGateway {
  constructor(private readonly http: HttpClient) {}

  async login(credentials: Credentials): Promise<User> {
    const session = await this.http.post<SessionResponse>(ApiRoute.Login, {
      body: credentials,
      skipRefresh: true,
    });
    return session.user;
  }

  logout(): Promise<void> {
    return this.http.post<void>(ApiRoute.Logout, { skipRefresh: true });
  }

  me(): Promise<User> {
    return this.http.get<User>(ApiRoute.Me);
  }

  changePassword(change: PasswordChange): Promise<void> {
    return this.http.post<void>(ApiRoute.ChangePassword, { body: change });
  }
}
