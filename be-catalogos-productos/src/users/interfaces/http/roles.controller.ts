import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../../auth/interfaces/http/auth.decorators';
import { ApiSecurity } from '../../../common/constants';
import { Permission, Route, RouteParam } from '../../../common/enums';
import { CreateRole } from '../../application/create-role.use-case';
import { DeleteRole } from '../../application/delete-role.use-case';
import { GetRole } from '../../application/get-role.use-case';
import { ListPermissions } from '../../application/list-permissions.use-case';
import { ListRoles } from '../../application/list-roles.use-case';
import { UpdateRole } from '../../application/update-role.use-case';
import type { PermissionView, RoleView } from '../../domain/role';
import { CreateRoleDto, PermissionResponse, RoleResponse, UpdateRoleDto } from './dto/roles.dto';

/** Roles y catálogo de permisos (diseño HU-03, 5.12). Solo traduce HTTP ↔ casos de uso. */
@ApiTags(Route.Roles)
@ApiCookieAuth(ApiSecurity.Cookie)
@Controller()
export class RolesController {
  constructor(
    private readonly listPermissions: ListPermissions,
    private readonly listRoles: ListRoles,
    private readonly getRole: GetRole,
    private readonly createRole: CreateRole,
    private readonly updateRole: UpdateRole,
    private readonly deleteRole: DeleteRole,
  ) {}

  @RequirePermission(Permission.RolesRead)
  @Get(Route.Permissions)
  @ApiOkResponse({ type: [PermissionResponse] })
  permissions(): PermissionView[] {
    return this.listPermissions.execute();
  }

  @RequirePermission(Permission.RolesRead)
  @Get(Route.Roles)
  @ApiOkResponse({ type: [RoleResponse] })
  list(): Promise<RoleView[]> {
    return this.listRoles.execute();
  }

  @RequirePermission(Permission.RolesRead)
  @Get(Route.RoleByCode)
  @ApiOkResponse({ type: RoleResponse })
  get(@Param(RouteParam.Code) code: string): Promise<RoleView> {
    return this.getRole.execute(code);
  }

  @RequirePermission(Permission.RolesManage)
  @Post(Route.Roles)
  @ApiCreatedResponse({ type: RoleResponse })
  create(@Body() dto: CreateRoleDto): Promise<RoleView> {
    return this.createRole.execute(dto);
  }

  @RequirePermission(Permission.RolesManage)
  @Put(Route.RoleByCode)
  @ApiOkResponse({ type: RoleResponse })
  update(@Param(RouteParam.Code) code: string, @Body() dto: UpdateRoleDto): Promise<RoleView> {
    return this.updateRole.execute(code, dto);
  }

  @RequirePermission(Permission.RolesManage)
  @Delete(Route.RoleByCode)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param(RouteParam.Code) code: string): Promise<void> {
    return this.deleteRole.execute(code);
  }
}
