import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { OrderItemDto } from './order-item.dto';

export class CreateOrderDto {
  // El gateway lo reemplaza con el id del usuario del token JWT
  @ApiHideProperty()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({
    description: 'Lista de productos a pedir (al menos uno)',
    type: [OrderItemDto],
    required: true,
  })
  @IsArray({ message: 'Los items deben ser un arreglo' })
  @ArrayMinSize(1, { message: 'Debe incluir al menos un producto' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
