import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsUUID } from 'class-validator';

export class MergeFavoritesDto {
  @ApiProperty({
    description: 'IDs de los productos favoritos guardados localmente',
    example: ['0190f1a0-7b2c-7d3e-8f4a-123456789abc'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('7', { each: true })
  readonly productIds: string[];
}
