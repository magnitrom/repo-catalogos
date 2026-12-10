import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MetadataKey, type Permission } from '../../../common/enums';
import { AuthenticateRequest } from '../../application/authenticate-request.use-case';
import { accessTokenOf } from './access-token';
import type { RequestWithActor } from './request-with-actor';

/**
 * Guard global: toda ruta exige sesión salvo `@Public()`. Solo extrae el token y los metadatos de
 * la ruta; la decisión (sesión, contraseña temporal, permiso) es de `AuthenticateRequest`.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authenticate: AuthenticateRequest,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(MetadataKey.Public, targets)) return true;

    const request = context.switchToHttp().getRequest<RequestWithActor>();
    request.actor = await this.authenticate.execute({
      token: accessTokenOf(request),
      permission: this.reflector.getAllAndOverride<Permission>(
        MetadataKey.RequiredPermission,
        targets,
      ),
      allowPendingPasswordChange:
        this.reflector.getAllAndOverride<boolean>(
          MetadataKey.AllowPendingPasswordChange,
          targets,
        ) ?? false,
    });
    return true;
  }
}
