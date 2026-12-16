import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsStrongPassword,
} from 'class-validator';

export class RegisterUserDto {
  @ApiProperty({
    description: 'Nombre completo del usuario',
    example: 'Pepito Parker',
  })
  @IsString({ message: 'El nombre debe ser un texto válido' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  readonly name: string;

  @ApiProperty({
    description: 'Correo electrónico del usuario (debe ser único)',
    example: 'admin@host.com',
  })
  @IsEmail({}, { message: 'El correo electrónico debe ser válido' })
  @IsString({ message: 'El correo electrónico debe ser un texto válido' })
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
  readonly email: string;

  @ApiProperty({
    description: 'Contraseña del usuario (mínimo 8 caracteres)',
    example: 'Abc123456',
    minLength: 8,
  })
  @IsString({ message: 'La contraseña debe ser un texto válido' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  @IsStrongPassword(
    {
      minLength: 8,
      minLowercase: 0,
      minUppercase: 0,
      minNumbers: 0,
      minSymbols: 0,
    },
    {
      message: 'La contraseña debe tener al menos 8 caracteres.',
    },
  )
  readonly password: string;
}
