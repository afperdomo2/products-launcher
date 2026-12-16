import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { OrderStatus } from '../enums/order.enum';

export class StatusDto {
  @ApiProperty({
    description: 'Estado de la orden',
    enum: OrderStatus,
    example: OrderStatus.PAID,
  })
  @IsEnum(OrderStatus, {
    message: `El estado debe ser un valor válido: ${Object.values(OrderStatus).join(', ')}`,
  })
  @IsNotEmpty({ message: 'El estado es obligatorio' })
  status: OrderStatus;
}
