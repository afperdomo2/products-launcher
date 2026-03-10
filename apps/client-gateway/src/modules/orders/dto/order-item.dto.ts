import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive } from 'class-validator';

export class OrderItemDto {
  @ApiProperty({
    description: 'Product ID',
    example: 1,
    required: true,
  })
  @IsNumber({}, { message: 'El ID del producto debe ser un número válido' })
  @IsPositive({ message: 'El ID del producto debe ser mayor a 0' })
  @IsNotEmpty({ message: 'El ID del producto es obligatorio' })
  productId: number;

  @ApiProperty({
    description: 'Quantity of the product',
    example: 10,
    required: true,
  })
  @IsNumber({}, { message: 'La cantidad debe ser un número válido' })
  @IsPositive({ message: 'La cantidad debe ser mayor a 0' })
  @IsNotEmpty({ message: 'La cantidad es obligatoria' })
  quantity: number;
}
