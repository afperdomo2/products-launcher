import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsStrongPassword } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({
    description: 'Contraseña actual del usuario',
    example: 'Abc123456',
  })
  @IsString({ message: 'La contraseña actual debe ser un texto válido' })
  @IsNotEmpty({ message: 'La contraseña actual es obligatoria' })
  readonly currentPassword: string;

  @ApiProperty({
    description: 'Nueva contraseña del usuario (mínimo 8 caracteres)',
    example: 'NuevaClave123',
    minLength: 8,
  })
  @IsString({ message: 'La contraseña nueva debe ser un texto válido' })
  @IsNotEmpty({ message: 'La contraseña nueva es obligatoria' })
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
  readonly newPassword: string;
}
