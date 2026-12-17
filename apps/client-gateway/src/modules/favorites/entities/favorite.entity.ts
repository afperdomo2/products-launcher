import { ApiProperty } from '@nestjs/swagger';

import { PaginationMetaDto } from 'src/common/dto/pagination-meta.dto';
import { ProductResponseDto } from 'src/modules/products/entities/product.entity';

export class FavoriteResponseDto {
  @ApiProperty({
    description: 'ID del favorito (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  id: string;

  @ApiProperty({
    description: 'ID del producto favorito (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abd',
  })
  productId: string;

  @ApiProperty({
    description: 'Fecha en que se marcó el producto como favorito',
    example: '2026-01-15T10:30:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Datos del producto favorito',
    type: ProductResponseDto,
  })
  product: ProductResponseDto;
}

export class FavoriteListResponseDto {
  @ApiProperty({
    description: 'Información de paginación',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;

  @ApiProperty({
    description: 'Favoritos de la página solicitada',
    type: [FavoriteResponseDto],
  })
  data: FavoriteResponseDto[];
}
