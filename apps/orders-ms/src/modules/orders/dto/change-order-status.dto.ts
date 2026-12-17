import { OrderStatus } from '@app/common';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';

export class ChangeOrderStatusDto {
  @IsUUID('7')
  @IsNotEmpty()
  readonly id: string;

  @IsEnum(OrderStatus, {
    message: `Status must be a valid enum value: ${Object.values(OrderStatus).join(', ')}`,
  })
  @IsNotEmpty()
  status: OrderStatus;
}
