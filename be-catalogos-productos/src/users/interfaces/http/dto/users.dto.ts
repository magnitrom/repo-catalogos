import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { UserSortField } from '../../../../common/enums';
import { BlankAsAbsent, ToBoolean, TrimLower } from '../../../../common/http/dto-transforms';
import { ListQueryDto } from '../../../../common/http/list-query.dto';
import { VALIDATION_MESSAGES as V } from '../../../../common/messages';

/** Largo de `users.username` en la base. */
const USERNAME_MAX = 150;

export class CreateUserDto {
  @ApiProperty({ example: 'ana@prueba.local', description: 'Se guarda en minúsculas' })
  @IsEmail({}, { message: V.email })
  @MaxLength(USERNAME_MAX, { message: V.maxLength })
  username!: string;

  @ApiProperty({ example: 'manager', description: 'Código de un rol existente' })
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  role!: string;
}

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'manager' })
  @IsOptional()
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  role?: string;

  @ApiPropertyOptional({ description: 'false desactiva la cuenta y cierra sus sesiones' })
  @IsOptional()
  @IsBoolean({ message: V.boolean })
  active?: boolean;
}

export class ManagedUserResponse {
  @ApiProperty({ example: 3 }) id!: number;
  @ApiProperty({ example: 'ana@prueba.local' }) username!: string;
  @ApiProperty({ example: 'manager' }) role!: string;
  @ApiProperty() active!: boolean;
  @ApiProperty() mustChangePassword!: boolean;
  @ApiProperty({ example: '2026-12-09T12:00:00Z' }) createdAt!: string;
}

export class CreatedUserResponse {
  @ApiProperty({ type: ManagedUserResponse }) user!: ManagedUserResponse;
  @ApiProperty({ example: 'x7Gq-2mLp-9ZtR-4kHw', description: 'Se muestra una sola vez' })
  temporaryPassword!: string;
}

/** Query de `GET /users` (diseño 010, 4.4). */
export class UserListQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: UserSortField, default: UserSortField.Id })
  @IsOptional()
  @BlankAsAbsent()
  @IsEnum(UserSortField, { message: V.oneOf(Object.values(UserSortField)) })
  sort?: UserSortField;

  @ApiPropertyOptional({ example: 'manager', description: 'Código de rol exacto' })
  @IsOptional()
  @TrimLower({ blankAsAbsent: true })
  @IsString({ message: V.text })
  role?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @ToBoolean()
  @IsBoolean({ message: V.boolean })
  active?: boolean;
}

/** Sobre de `GET /users`. */
export class ManagedUserPageResponse {
  @ApiProperty({ type: [ManagedUserResponse] }) items!: ManagedUserResponse[];
  @ApiProperty({ example: 3 }) total!: number;
  @ApiProperty({ example: 1 }) page!: number;
  @ApiProperty({ example: 20 }) pageSize!: number;
}
