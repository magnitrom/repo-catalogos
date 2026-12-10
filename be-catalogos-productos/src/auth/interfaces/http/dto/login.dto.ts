import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { VALIDATION_MESSAGES as V } from '../../../../common/messages';

/** Límites de entrada: evitan cuerpos enormes; la política real la aplica el dominio. */
const USERNAME_MAX = 150;
const PASSWORD_MAX = 200;

export class LoginDto {
  @ApiProperty({ example: 'admin@prueba.local' })
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  @MaxLength(USERNAME_MAX, { message: V.maxLength })
  username!: string;

  @ApiProperty({ example: 'Admin123!' })
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  @MaxLength(PASSWORD_MAX, { message: V.maxLength })
  password!: string;
}

export class ChangePasswordDto {
  @ApiProperty({ example: 'x7Gq-2mLp-9ZtR-4kHw' })
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  @MaxLength(PASSWORD_MAX, { message: V.maxLength })
  currentPassword!: string;

  @ApiProperty({ example: 'NuevaClave2026' })
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  @MaxLength(PASSWORD_MAX, { message: V.maxLength })
  newPassword!: string;
}
