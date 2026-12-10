import { ApiProperty, OmitType } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { Patterns } from '../../../../common/constants';
import { Permission } from '../../../../common/enums';
import { VALIDATION_MESSAGES as V } from '../../../../common/messages';

/** Largo de `roles.name` en la base. */
const ROLE_NAME_MAX = 100;

export class CreateRoleDto {
  @ApiProperty({ example: 'lector', pattern: Patterns.RoleCode.source })
  @IsString({ message: V.text })
  @Matches(Patterns.RoleCode, { message: V.roleCode })
  code!: string;

  @ApiProperty({ example: 'Lector' })
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  @MaxLength(ROLE_NAME_MAX, { message: V.maxLength })
  name!: string;

  @ApiProperty({ enum: Permission, isArray: true, example: [Permission.ProductsRead] })
  @IsArray({ message: V.list })
  @ArrayNotEmpty({ message: V.listNotEmpty })
  @IsString({ each: true, message: V.text })
  permissions!: string[];
}

/** El código es la clave del rol y no cambia. */
export class UpdateRoleDto extends OmitType(CreateRoleDto, ['code'] as const) {}

export class PermissionResponse {
  @ApiProperty({ enum: Permission }) code!: Permission;
  @ApiProperty({ example: 'Consultar productos' }) description!: string;
}

export class RoleResponse {
  @ApiProperty({ example: 'lector' }) code!: string;
  @ApiProperty({ example: 'Lector' }) name!: string;
  @ApiProperty({ enum: Permission, isArray: true }) permissions!: Permission[];
  @ApiProperty({ description: 'Rol del sistema: no se edita ni se elimina' }) system!: boolean;
  @ApiProperty({ description: 'Usuarios con este rol, activos o no' }) userCount!: number;
}
