import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';

import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentNotification } from './interfaces/payment-notification.interface';
import { NotificationsService } from './services/notifications.service';
import { OrdersService } from './services/orders.service';
import { PaymentsService } from './services/payments.service';

@Controller('payments')
@ApiTags('Payments')
export class PaymentsController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly notificationsService: NotificationsService,
    private readonly paymentsService: PaymentsService,
  ) {}

  /**
   * Permite crear una orden de pago con PayPal.
   * @param createOrder Datos de la orden (id, moneda e items).
   * @returns URL de redirección para completar el pago en PayPal.
   */
  @Post('create-order')
  @ApiOperation({
    summary: 'Crear nueva orden de pago',
    description:
      'Crea una nueva orden de pago en PayPal con los items especificados. Retorna una URL para que el usuario complete el pago.',
  })
  @ApiCreatedResponse({ description: 'Orden creada exitosamente' })
  async createOrder(@Body() createOrder: CreateOrderDto) {
    const url = await this.ordersService.createOrder(createOrder);
    return { url };
  }

  @MessagePattern('create.order')
  async createOrderMS(@Payload() createOrder: CreateOrderDto) {
    try {
      const url = await this.ordersService.createOrder(createOrder);
      return { url };
    } catch (error) {
      throw new RpcException({
        statusCode: HttpStatus.BAD_GATEWAY,
        message: error.message,
      });
    }
  }

  /**
   * Endpoint de redirección después de que el usuario complete el pago en PayPal.
   * Captura la orden de pago y retorna los detalles del pago realizado.
   * @param token Token/ID de la orden en PayPal.
   * @returns Detalles de la orden capturada (id, estado y pagador).
   */
  @Get('complete-order')
  @ApiOperation({
    summary: 'Completar orden de pago',
    description:
      'Endpoint de redirección después del pago exitoso en PayPal. Captura la orden y retorna los detalles del pago.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Pago realizado exitosamente',
  })
  @ApiUnprocessableEntityResponse({
    description: 'La orden ya fue capturada anteriormente',
  })
  async success(@Query('token') token: string) {
    const order = await this.ordersService.captureOrder(token);
    return {
      message: 'Pago realizado exitosamente',
      data: { orderId: order.id, status: order.status, payer: order.payer },
    };
  }

  /**
   * Endpoint de redirección cuando el usuario cancela el pago en PayPal.
   * Notifica al cliente que ha cancelado la operación.
   * @param token Token/ID de la orden cancelada.
   * @returns Mensaje de confirmación de cancelación.
   */
  @Get('cancel-order')
  @ApiOperation({
    summary: 'Cancelar orden de pago',
    description:
      'Endpoint de redirección cuando el usuario cancela el pago en PayPal.',
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'Orden cancelada' })
  cancel(@Query('token') token: string) {
    return { message: `Orden cancelada por ID: ${token}` };
  }

  /**
   * Webhook de PayPal para recibir notificaciones de pagos completados.
   * Este endpoint es llamado automáticamente por PayPal cuando se completa un pago.
   * NOTA: Requiere HTTPS y debe estar expuesto públicamente para que PayPal pueda enviar notificaciones.
   * @param body Datos de la notificación enviada por PayPal.
   * @returns Confirmación sin contenido (204 No Content).
   */
  @Post('payment-notification')
  @ApiOperation({
    summary: 'Webhook de notificación de pago (HTTPS requerido)',
    description:
      'Recibe notificaciones de PayPal cuando se completa un pago. Procesa el evento PAYMENT.CAPTURE.COMPLETED.',
  })
  @ApiNoContentResponse({ description: 'Notificación recibida y procesada' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async notification(@Body() body: PaymentNotification): Promise<void> {
    if (body.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
      await this.paymentsService.processPayment(body);
    }
  }

  /**
   * Crea un webhook en PayPal para recibir notificaciones de eventos de pago.
   * Se debe tener configurada la variable de entorno BASE_URL con HTTPS para que PayPal
   * pueda enviar notificaciones.
   * @returns Datos del webhook creado (ID, URL y eventos suscritos).
   */
  @Post('webhooks')
  @ApiOperation({
    summary: 'Crear webhook de PayPal (HTTPS requerido)',
    description:
      'Suscribe la aplicación a eventos de pago de PayPal. Se registra automáticamente el endpoint de notificaciones.',
  })
  async stripeWebhook() {
    const webhook = await this.notificationsService.createWebhook();
    return { webhook };
  }

  /**
   * Obtiene la lista de todos los webhooks registrados en PayPal.
   * @returns Lista de webhooks con sus IDs, URLs y eventos suscritos.
   */
  @Get('webhooks')
  @ApiOperation({
    summary: 'Listar webhooks',
    description:
      'Obtiene todos los webhooks registrados en la cuenta de PayPal.',
  })
  getWebhooks() {
    return this.notificationsService.getWebhooks();
  }

  /**
   * Elimina un webhook registrado en PayPal.
   * @param id ID único del webhook a eliminar.
   * @returns Mensaje de confirmación de eliminación.
   */
  @Delete('webhooks/:id')
  @ApiOperation({
    summary: 'Eliminar webhook',
    description:
      'Elimina un webhook específico registrado en PayPal. El ID debe ser válido.',
  })
  async deleteWebhooks(@Param('id') id: string) {
    await this.notificationsService.deleteWebhook(id);
    return { message: 'Webhook eliminado exitosamente' };
  }
}
