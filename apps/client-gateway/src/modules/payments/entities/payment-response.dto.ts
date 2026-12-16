import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PaymentOrderCreatedResponseDto {
  @ApiProperty({
    description:
      'URL de PayPal a la que se debe redirigir al usuario para completar el pago',
    example:
      'https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T',
  })
  url: string;
}

export class PaymentPayerDto {
  @ApiPropertyOptional({
    description: 'Nombre y apellido del pagador',
    example: { given_name: 'Ana', surname: 'Pérez' },
    type: Object,
  })
  name?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Correo electrónico del pagador',
    example: 'ana@host.com',
  })
  email_address?: string;

  @ApiPropertyOptional({
    description: 'ID del pagador en PayPal',
    example: 'QYR5Z8XDVJNXQ',
  })
  payer_id?: string;

  @ApiPropertyOptional({
    description: 'País del pagador (código ISO 3166-1 alfa-2)',
    example: { country_code: 'US' },
    type: Object,
  })
  address?: Record<string, unknown>;
}

export class CompletePaymentOrderDataDto {
  @ApiProperty({
    description: 'ID de la orden en PayPal',
    example: '5O190127TN364715T',
  })
  orderId: string;

  @ApiProperty({
    description: 'Estado de la orden en PayPal',
    example: 'COMPLETED',
  })
  status: string;

  @ApiProperty({
    description: 'Datos del pagador devueltos por PayPal',
    type: PaymentPayerDto,
  })
  payer: PaymentPayerDto;
}

export class CompletePaymentOrderResponseDto {
  @ApiProperty({
    description: 'Mensaje de confirmación del pago',
    example: 'Pago realizado exitosamente',
  })
  message: string;

  @ApiProperty({
    description: 'Detalles de la orden capturada',
    type: CompletePaymentOrderDataDto,
  })
  data: CompletePaymentOrderDataDto;
}

export class WebhookEventTypeDto {
  @ApiProperty({
    description: 'Nombre del evento suscripto',
    example: 'PAYMENT.CAPTURE.COMPLETED',
  })
  name: string;
}

export class PaypalWebhookDto {
  @ApiProperty({
    description: 'ID del webhook en PayPal',
    example: 'WH-2WR32451HC0233532-67976317FL4543714',
  })
  id: string;

  @ApiProperty({
    description: 'URL a la que PayPal envía las notificaciones',
    example: 'https://mi-tienda.example.com/api/payments/payment-notification',
  })
  url: string;

  @ApiProperty({
    description: 'Tipos de eventos suscriptos',
    type: [WebhookEventTypeDto],
  })
  event_types: WebhookEventTypeDto[];
}

export class CreateWebhookResponseDto {
  @ApiProperty({
    description: 'Webhook creado en PayPal',
    type: PaypalWebhookDto,
  })
  webhook: PaypalWebhookDto;
}

export class WebhookListResponseDto {
  @ApiProperty({
    description: 'Webhooks registrados en la cuenta de PayPal',
    type: [PaypalWebhookDto],
  })
  webhooks: PaypalWebhookDto[];
}

export class DeleteWebhookResponseDto {
  @ApiProperty({
    description: 'Mensaje de confirmación',
    example: 'Webhook eliminado exitosamente',
  })
  message: string;
}
