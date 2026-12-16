import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

import { CreateProductDto } from './create-product.dto';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiPropertyOptional({
    description: 'Indica si el producto está disponible para la venta',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  available?: boolean;
}
