import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString } from 'class-validator';

export class ItemPaymentDto {
  @ApiProperty({
    description: 'Nombre o descripción del artículo',
    required: true,
    example: 'iPhone 15 Pro Max',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Precio unitario del artículo en la moneda especificada',
    required: true,
    example: 1500.0,
    type: 'number',
  })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  price: number;

  @ApiProperty({
    description: 'Cantidad de artículos a comprar',
    required: true,
    example: 2,
    type: 'number',
  })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  quantity: number;
}
