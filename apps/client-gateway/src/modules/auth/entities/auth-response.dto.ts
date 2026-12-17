import { ApiProperty } from '@nestjs/swagger';

import { UserResponseDto } from 'src/modules/users/entities/user.entity';

export class AuthResponseDto {
  @ApiProperty({
    description: 'Datos del usuario autenticado',
    type: UserResponseDto,
  })
  user: UserResponseDto;
}
