import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';

import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
import { Services } from 'src/enums';
import { Role } from '@app/common';
import { Public, Roles } from '../auth/decorators';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  CompletePaymentOrderResponseDto,
  CreateWebhookResponseDto,
  DeleteWebhookResponseDto,
  PaymentOrderCreatedResponseDto,
  WebhookListResponseDto,
} from './entities/payment-response.dto';

@Controller('payments')
@ApiTags('Pagos')
export class PaymentsController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Roles(Role.CUSTOMER)
  @Post('create-order')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear una orden de pago en PayPal 👤',
    description:
      'Crea una nueva orden de pago en PayPal con los ítems especificados y devuelve la URL para que el usuario complete el pago. Solo clientes.',
  })
  @ApiCreatedResponse({
    description: 'Orden de pago creada exitosamente',
    type: PaymentOrderCreatedResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Los datos de la orden de pago son inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol CUSTOMER',
    type: ErrorResponseDto,
  })
  @ApiBadGatewayResponse({
    description: 'Error al comunicarse con PayPal',
    type: ErrorResponseDto,
  })
  async createOrder(@Body() createOrder: CreateOrderDto) {
    try {
      return await firstValueFrom(
        this.client.send('payments.createOrder', createOrder),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Public()
  @Get('complete-order')
  @ApiOperation({
    summary: 'Completar una orden de pago',
    description:
      'Endpoint público de redirección después del pago exitoso en PayPal. Captura la orden y devuelve los detalles del pago. PayPal redirige aquí con el parámetro ?token=... configurado en FRONTEND_RETURN_URL.',
  })
  @ApiQuery({
    name: 'token',
    required: true,
    description: 'Token de la orden que PayPal agrega a la URL de retorno',
    example: '5O190127TN364715T',
  })
  @ApiOkResponse({
    status: HttpStatus.OK,
    description: 'Pago realizado exitosamente',
    type: CompletePaymentOrderResponseDto,
  })
  @ApiUnprocessableEntityResponse({
    description: 'La orden ya fue capturada anteriormente',
    type: ErrorResponseDto,
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al capturar la orden en PayPal',
    type: ErrorResponseDto,
  })
  async completeOrder(@Query('token') token: string) {
    try {
      return await firstValueFrom(
        this.client.send('payments.captureOrder', { token }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Public()
  @Post('payment-notification')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Recibir notificación de pago de PayPal (webhook)',
    description:
      'Endpoint público que recibe las notificaciones de PayPal cuando se completa un pago (requiere URL pública HTTPS en BASE_URL). Solo procesa el evento PAYMENT.CAPTURE.COMPLETED, que marca la orden como PAID y registra el pago. Responde 204 sin cuerpo.',
  })
  @ApiBody({
    description:
      'Evento enviado por PayPal. Solo se procesa cuando event_type es PAYMENT.CAPTURE.COMPLETED.',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'ID del evento en PayPal',
          example: 'WH-2WR32451HC0233532-67976317FL4543714',
        },
        event_type: {
          type: 'string',
          description: 'Tipo de evento de PayPal',
          example: 'PAYMENT.CAPTURE.COMPLETED',
        },
        summary: {
          type: 'string',
          description: 'Resumen del evento',
          example: 'Payment completed for $ 1,999.98 USD',
        },
        resource: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'ID del pago en PayPal',
              example: '5O190127TN364715T',
            },
            custom_id: {
              type: 'string',
              description: 'ID de la orden (UUID v7)',
              example: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
            },
            amount: {
              type: 'object',
              properties: {
                value: {
                  type: 'string',
                  description: 'Monto pagado',
                  example: '1999.98',
                },
                currency_code: {
                  type: 'string',
                  description: 'Moneda del pago (ISO 4217)',
                  example: 'USD',
                },
              },
            },
          },
        },
      },
    },
  })
  @ApiNoContentResponse({ description: 'Notificación recibida y procesada' })
  async paymentNotification(@Body() body: any) {
    try {
      await firstValueFrom(
        this.client.send('payments.paymentNotification', body),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Roles(Role.ADMIN)
  @Post('webhooks')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear un webhook de PayPal 🔒',
    description:
      'Suscribe la aplicación al evento PAYMENT.CAPTURE.COMPLETED en PayPal y registra automáticamente el endpoint de notificaciones (BASE_URL/payments/payment-notification, requiere HTTPS público). Solo administradores.',
  })
  @ApiCreatedResponse({
    description: 'Webhook creado exitosamente',
    type: CreateWebhookResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al comunicarse con PayPal',
    type: ErrorResponseDto,
  })
  async createWebhook() {
    try {
      return await firstValueFrom(
        this.client.send('payments.createWebhook', {}),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Roles(Role.ADMIN)
  @Get('webhooks')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar webhooks 🔒',
    description:
      'Obtiene todos los webhooks registrados en la cuenta de PayPal. Solo administradores.',
  })
  @ApiOkResponse({
    description: 'Lista de webhooks registrados en PayPal',
    type: WebhookListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al comunicarse con PayPal',
    type: ErrorResponseDto,
  })
  async getWebhooks() {
    try {
      return await firstValueFrom(this.client.send('payments.getWebhooks', {}));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Roles(Role.ADMIN)
  @Delete('webhooks/:id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Eliminar un webhook 🔒',
    description:
      'Elimina un webhook específico registrado en PayPal. Solo administradores.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID del webhook en PayPal (formato WH-...)',
    example: 'WH-2WR32451HC0233532-67976317FL4543714',
  })
  @ApiOkResponse({
    description: 'Webhook eliminado exitosamente',
    type: DeleteWebhookResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token inválido o ausente',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene rol ADMIN',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Webhook no encontrado',
    type: ErrorResponseDto,
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al comunicarse con PayPal',
    type: ErrorResponseDto,
  })
  async deleteWebhook(@Param('id') id: string) {
    try {
      return await firstValueFrom(
        this.client.send('payments.deleteWebhook', { id }),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
