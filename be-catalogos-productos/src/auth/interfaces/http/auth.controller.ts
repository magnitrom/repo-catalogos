import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { ApiSecurity } from '../../../common/constants';
import { CookieName, Permission, Route, RouteParam } from '../../../common/enums';
import { ChangePassword } from '../../application/change-password.use-case';
import type { IssuedSession } from '../../application/issued-session';
import { Login } from '../../application/login.use-case';
import { Logout } from '../../application/logout.use-case';
import { RefreshSession } from '../../application/refresh-session.use-case';
import { ResetPassword } from '../../application/reset-password.use-case';
import type { Actor, UserView } from '../../domain/user';
import { accessTokenOf } from './access-token';
import { AuthCookies } from './auth-cookies';
import {
  AllowPendingPasswordChange,
  CurrentActor,
  Public,
  RequirePermission,
} from './auth.decorators';
import { SessionResponse, TemporaryPasswordResponse, UserResponse } from './dto/auth-responses.dto';
import { ChangePasswordDto, LoginDto } from './dto/login.dto';
import type { RequestWithActor } from './request-with-actor';

/** Endpoints de autenticación (contrato, sección 5.1). Solo traduce HTTP ↔ casos de uso. */
@ApiTags(Route.Auth)
@ApiCookieAuth(ApiSecurity.Cookie)
@Controller(Route.Auth)
export class AuthController {
  constructor(
    private readonly login: Login,
    private readonly refreshSession: RefreshSession,
    private readonly logoutSession: Logout,
    private readonly changePassword: ChangePassword,
    private readonly resetPassword: ResetPassword,
    private readonly cookies: AuthCookies,
  ) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post(Route.Login)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: SessionResponse })
  async signIn(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionResponse> {
    return this.respond(res, await this.login.execute(dto));
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post(Route.Refresh)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: SessionResponse })
  async refresh(
    @Req() req: RequestWithActor,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionResponse> {
    return this.respond(res, await this.refreshSession.execute(req.cookies[CookieName.Refresh]));
  }

  @Public()
  @Post(Route.Logout)
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() req: RequestWithActor,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.logoutSession.execute(accessTokenOf(req));
    this.cookies.clear(res);
  }

  @AllowPendingPasswordChange()
  @Get(Route.Me)
  @ApiOkResponse({ type: UserResponse })
  me(@CurrentActor() actor: Actor): UserView {
    const { sessionId: _sessionId, ...user } = actor;
    void _sessionId;
    return user;
  }

  @AllowPendingPasswordChange()
  @Post(Route.ChangePassword)
  @HttpCode(HttpStatus.NO_CONTENT)
  async change(@CurrentActor() actor: Actor, @Body() dto: ChangePasswordDto): Promise<void> {
    await this.changePassword.execute(actor, dto);
  }

  @RequirePermission(Permission.UsersResetPassword)
  @Post(Route.ResetPassword)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: TemporaryPasswordResponse })
  reset(
    @CurrentActor() actor: Actor,
    @Param(RouteParam.Username) username: string,
  ): Promise<TemporaryPasswordResponse> {
    return this.resetPassword.execute({ username, requestedBy: actor });
  }

  private respond(res: Response, session: IssuedSession): SessionResponse {
    this.cookies.write(res, session);
    return { accessToken: session.accessToken, user: session.user };
  }
}
