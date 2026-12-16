import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PaginationMetaDto } from 'src/common/dto/pagination-meta.dto';

export class ProductResponseDto {
  @ApiProperty({
    description: 'ID único del producto (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  id: string;

  @ApiProperty({
    description: 'Nombre del producto',
    example: 'Iphone 15 pro max',
  })
  name: string;

  @ApiProperty({
    description: 'Descripción del producto',
    example: 'El mejor teléfono del mercado',
  })
  description: string;

  @ApiProperty({
    description: 'Precio unitario del producto',
    example: 999.99,
  })
  price: number;

  @ApiProperty({
    description: 'Cantidad disponible en inventario',
    example: 100,
  })
  stock: number;

  @ApiProperty({
    description: 'Indica si el producto está disponible para la venta',
    example: true,
  })
  available: boolean;

  @ApiProperty({
    description: 'Fecha de creación del producto',
    example: '2026-01-15T10:30:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización del producto',
    example: '2026-01-15T10:30:00.000Z',
  })
  updatedAt: Date;

  @ApiPropertyOptional({
    description: 'Fecha de eliminación lógica del producto (si fue eliminado)',
    example: null,
    nullable: true,
  })
  deletedAt?: Date | null;
}

export class ProductListResponseDto {
  @ApiProperty({
    description: 'Información de paginación',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;

  @ApiProperty({
    description: 'Productos de la página solicitada',
    type: [ProductResponseDto],
  })
  data: ProductResponseDto[];
}
