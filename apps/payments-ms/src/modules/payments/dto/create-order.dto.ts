import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
  IsUUID,
  Length,
  ValidateNested,
} from 'class-validator';

import { ItemPaymentDto } from 'src/modules/payments/dto/item-payment.dto';

export class CreateOrderDto {
  @ApiProperty({
    description: 'ID único de la orden (UUID v4)',
    required: true,
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  orderId: string;

  @ApiProperty({
    description: 'Código de moneda ISO 4217 (3 caracteres)',
    required: true,
    example: 'USD',
    enum: ['USD', 'EUR', 'MXN'],
  })
  @IsString()
  @Length(3, 3)
  @IsNotEmpty()
  currency: string;

  @ApiProperty({
    description:
      'Lista de artículos a comprar. Debe contener al menos un artículo.',
    type: [ItemPaymentDto],
    required: true,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemPaymentDto)
  items: ItemPaymentDto[];
}
