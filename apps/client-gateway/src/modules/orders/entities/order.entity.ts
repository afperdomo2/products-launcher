import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PaginationMetaDto } from 'src/common/dto/pagination-meta.dto';
import { OrderStatus } from '../enums/order.enum';

export class OrderItemResponseDto {
  @ApiProperty({
    description: 'ID del producto (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  productId: string;

  @ApiProperty({
    description: 'Cantidad solicitada del producto',
    example: 2,
  })
  quantity: number;

  @ApiProperty({
    description: 'Precio unitario del producto al momento de crear la orden',
    example: 999.99,
  })
  price: number;

  @ApiPropertyOptional({
    description:
      'Nombre del producto (incluido en la creación y en el detalle de la orden)',
    example: 'Iphone 15 pro max',
  })
  product?: string;
}

export class PaidOrderResponseDto {
  @ApiProperty({
    description: 'ID del pago en PayPal',
    example: '5O190127TN364715T',
  })
  paymentId: string;

  @ApiProperty({
    description: 'Monto total pagado',
    example: 1999.98,
  })
  totalPaid: number;

  @ApiProperty({
    description: 'Moneda del pago (ISO 4217)',
    example: 'USD',
  })
  currency: string;
}

export class OrderResponseDto {
  @ApiProperty({
    description: 'ID único de la orden (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  })
  id: string;

  @ApiProperty({
    description: 'ID del usuario que creó la orden (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abd',
  })
  userId: string;

  @ApiProperty({
    description: 'Monto total de la orden',
    example: 1999.98,
  })
  totalAmount: number;

  @ApiProperty({
    description: 'Cantidad total de artículos de la orden',
    example: 2,
  })
  totalItems: number;

  @ApiProperty({
    description: 'Estado actual de la orden',
    enum: OrderStatus,
    example: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @ApiProperty({
    description: 'Indica si la orden fue pagada',
    example: false,
  })
  paid: boolean;

  @ApiProperty({
    description: 'Fecha de creación de la orden',
    example: '2026-01-15T10:30:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización de la orden',
    example: '2026-01-15T10:30:00.000Z',
  })
  updatedAt: Date;

  @ApiPropertyOptional({
    description:
      'Ítems de la orden (incluidos en la creación y en el detalle de la orden)',
    type: [OrderItemResponseDto],
  })
  OrderItem?: OrderItemResponseDto[];

  @ApiPropertyOptional({
    description:
      'Datos del pago asociado (incluido en el detalle cuando la orden está pagada)',
    type: PaidOrderResponseDto,
    nullable: true,
  })
  PaidOrder?: PaidOrderResponseDto | null;
}

export class OrderListResponseDto {
  @ApiProperty({
    description: 'Información de paginación',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;

  @ApiProperty({
    description: 'Órdenes de la página solicitada',
    type: [OrderResponseDto],
  })
  data: OrderResponseDto[];
}
