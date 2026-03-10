import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { OrderStatus } from '../enums/order.enum';

export class StatusDto {
  @ApiProperty({
    description: 'Status of the order',
    enum: OrderStatus,
    required: false,
  })
  @IsEnum(OrderStatus, {
    message: `El estado debe ser un valor válido: ${Object.values(OrderStatus).join(', ')}`,
  })
  @IsNotEmpty({ message: 'El estado es obligatorio' })
  status?: OrderStatus;
}
