import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import { MetadataKey, type Permission } from '../../../common/enums';
import type { Actor } from '../../domain/user';
import type { RequestWithActor } from './request-with-actor';

/** Ruta abierta: el guard de sesión no la exige (login, refresh, logout, health). */
export const Public = () => SetMetadata(MetadataKey.Public, true);

/** Ruta que un usuario con contraseña temporal puede usar: me, logout, change-password. */
export const AllowPendingPasswordChange = () =>
  SetMetadata(MetadataKey.AllowPendingPasswordChange, true);

/** Permiso que exige la ruta (ADR-018); sin él, 403. */
export const RequirePermission = (permission: Permission) =>
  SetMetadata(MetadataKey.RequiredPermission, permission);

/** Usuario autenticado de la petición, que dejó el guard de sesión. */
export const CurrentActor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Actor =>
    ctx.switchToHttp().getRequest<RequestWithActor>().actor,
);
