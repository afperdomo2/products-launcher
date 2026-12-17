import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
  IsUUID,
} from 'class-validator';

export class ChangePasswordDto {
  @IsUUID('7')
  @IsNotEmpty()
  readonly id: string;

  @IsOptional()
  @IsString()
  readonly sessionToken?: string;

  @IsString()
  @IsNotEmpty({ message: 'La contraseña actual es obligatoria' })
  readonly currentPassword: string;

  @IsString()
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
