import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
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
