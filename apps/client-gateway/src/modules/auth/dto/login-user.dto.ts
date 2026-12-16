import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginUserDto {
  @ApiProperty({
    description: 'Correo electrónico del usuario',
    example: 'admin@host.com',
  })
  @IsEmail({}, { message: 'El correo electrónico debe ser válido' })
  @IsString({ message: 'El correo electrónico debe ser un texto válido' })
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
  readonly email: string;

  @ApiProperty({
    description: 'Contraseña del usuario',
    example: 'Abc123456',
  })
  @IsString({ message: 'La contraseña debe ser un texto válido' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  readonly password: string;
}
