import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsStrongPassword,
} from 'class-validator';

export class RegisterUserDto {
  @ApiProperty({
    description: 'User name',
    example: 'Pepito Parker',
  })
  @IsString({ message: 'El nombre debe ser un texto válido' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  readonly name: string;

  @ApiProperty({
    description: 'User email',
    example: 'admin@host.com',
  })
  @IsEmail({}, { message: 'El correo electrónico debe ser válido' })
  @IsString({ message: 'El correo electrónico debe ser un texto válido' })
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
  readonly email: string;

  @ApiProperty({
    description: 'User password',
    example: 'Abc123456',
  })
  @IsString({ message: 'La contraseña debe ser un texto válido' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  @IsStrongPassword(
    {
      minLength: 8,
      minLowercase: 0,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 0,
    },
    {
      message:
        'La contraseña debe tener al menos 8 caracteres, incluyendo al menos una letra mayúscula y un número.',
    },
  )
  readonly password: string;
}
