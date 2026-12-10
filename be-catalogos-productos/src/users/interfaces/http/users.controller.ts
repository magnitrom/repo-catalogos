import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentActor, RequirePermission } from '../../../auth/interfaces/http/auth.decorators';
import type { Actor } from '../../../auth/domain/user';
import { ApiSecurity } from '../../../common/constants';
import { Permission, Route, RouteParam } from '../../../common/enums';
import { CreateUser } from '../../application/create-user.use-case';
import { GetUser } from '../../application/get-user.use-case';
import { ListUsers } from '../../application/list-users.use-case';
import { UpdateUser } from '../../application/update-user.use-case';
import type { ManagedUserView } from '../../domain/managed-user';
import {
  CreatedUserResponse,
  CreateUserDto,
  ManagedUserResponse,
  UpdateUserDto,
} from './dto/users.dto';

/** Cuentas de usuario (diseño HU-03, 5.12). Quitar el acceso es desactivar: no hay borrado. */
@ApiTags(Route.Users)
@ApiCookieAuth(ApiSecurity.Cookie)
@Controller()
export class UsersController {
  constructor(
    private readonly listUsers: ListUsers,
    private readonly getUser: GetUser,
    private readonly createUser: CreateUser,
    private readonly updateUser: UpdateUser,
  ) {}

  @RequirePermission(Permission.UsersRead)
  @Get(Route.Users)
  @ApiOkResponse({ type: [ManagedUserResponse] })
  list(): Promise<ManagedUserView[]> {
    return this.listUsers.execute();
  }

  @RequirePermission(Permission.UsersRead)
  @Get(Route.UserByUsername)
  @ApiOkResponse({ type: ManagedUserResponse })
  get(@Param(RouteParam.Username) username: string): Promise<ManagedUserView> {
    return this.getUser.execute(username);
  }

  @RequirePermission(Permission.UsersManage)
  @Post(Route.Users)
  @ApiCreatedResponse({ type: CreatedUserResponse })
  create(@Body() dto: CreateUserDto): Promise<CreatedUserResponse> {
    return this.createUser.execute(dto);
  }

  @RequirePermission(Permission.UsersManage)
  @Patch(Route.UserByUsername)
  @ApiOkResponse({ type: ManagedUserResponse })
  update(
    @CurrentActor() actor: Actor,
    @Param(RouteParam.Username) username: string,
    @Body() dto: UpdateUserDto,
  ): Promise<ManagedUserView> {
    return this.updateUser.execute(actor, username, dto);
  }
}
