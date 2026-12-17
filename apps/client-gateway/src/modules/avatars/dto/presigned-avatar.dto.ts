import { ApiProperty } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class PresignedAvatarDto {
  @ApiProperty({
    description: 'Nombre original del archivo',
    example: 'foto.png',
  })
  @IsString({ message: 'El nombre del archivo debe ser un texto válido' })
  @IsNotEmpty({ message: 'El nombre del archivo es obligatorio' })
  @MaxLength(255, {
    message: 'El nombre del archivo no puede superar 255 caracteres',
  })
  @Matches(/\.(jpe?g|png|webp)$/i, {
    message: 'fileName debe tener extensión .jpg, .jpeg, .png o .webp',
  })
  readonly fileName: string;

  @ApiProperty({
    description: 'Tipo MIME del archivo (debe coincidir con la extensión)',
    enum: ['image/jpeg', 'image/png', 'image/webp'],
    example: 'image/png',
  })
  @IsIn(['image/jpeg', 'image/png', 'image/webp'], {
    message: 'contentType debe ser image/jpeg, image/png o image/webp',
  })
  readonly contentType: string;
}
