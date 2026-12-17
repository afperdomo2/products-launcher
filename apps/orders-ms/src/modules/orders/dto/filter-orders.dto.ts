import { OrderStatus, Role } from '@app/common';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PaginationDto } from 'src/common/dto/pagination.dto';

export class FilterOrdersDto extends PaginationDto {
  @IsEnum(OrderStatus, {
    message: `Status must be a valid enum value: ${Object.values(OrderStatus).join(', ')}`,
  })
  @IsOptional()
  status?: OrderStatus;

  @IsOptional()
  @IsUUID('7')
  userId?: string;

  @IsOptional()
  @IsEnum(Role, {
    message: `Role must be a valid enum value: ${Object.values(Role).join(', ')}`,
  })
  role?: Role;
}
