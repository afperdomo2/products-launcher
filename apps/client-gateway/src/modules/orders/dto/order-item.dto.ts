import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsUUID } from 'class-validator';

export class OrderItemDto {
  @ApiProperty({
    description: 'Product ID (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
    required: true,
  })
  @IsUUID('7', { message: 'El ID del producto debe ser un UUID v7 válido' })
  @IsNotEmpty({ message: 'El ID del producto es obligatorio' })
  productId: string;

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
