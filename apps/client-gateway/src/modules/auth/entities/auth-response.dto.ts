import { ApiProperty } from '@nestjs/swagger';

import { UserResponseDto } from 'src/modules/users/entities/user.entity';

export class AuthResponseDto {
  @ApiProperty({
    description: 'Datos del usuario autenticado',
    type: UserResponseDto,
  })
  user: UserResponseDto;

  @ApiProperty({
    description:
      'Token JWT firmado (expira en 2 horas). Se envía en el header Authorization: Bearer <token>.',
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjAxOTBmMWEwIn0.firma',
  })
  token: string;
}
