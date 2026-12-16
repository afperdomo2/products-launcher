import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { OrderStatus } from '../enums/order.enum';

export class FilterOrdersDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filtrar órdenes por estado',
    enum: OrderStatus,
  })
  @IsEnum(OrderStatus, {
    message: `El estado debe ser un valor válido: ${Object.values(OrderStatus).join(', ')}`,
  })
  @IsOptional()
  status?: OrderStatus;
}
