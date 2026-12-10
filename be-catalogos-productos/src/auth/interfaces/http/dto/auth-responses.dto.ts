import { ApiProperty } from '@nestjs/swagger';
import { Permission } from '../../../../common/enums';

export class UserResponse {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ example: 'admin@prueba.local' }) username!: string;
  @ApiProperty({ example: 'admin' }) role!: string;
  @ApiProperty({ enum: Permission, isArray: true }) permissions!: Permission[];
  @ApiProperty({ example: false }) mustChangePassword!: boolean;
}

export class SessionResponse {
  @ApiProperty({ description: 'Solo para clientes sin cookies; el Front lo ignora' })
  accessToken!: string;
  @ApiProperty({ type: UserResponse }) user!: UserResponse;
}

export class TemporaryPasswordResponse {
  @ApiProperty({ example: 'manager@prueba.local' }) username!: string;
  @ApiProperty({ example: 'x7Gq-2mLp-9ZtR-4kHw' }) temporaryPassword!: string;
}
