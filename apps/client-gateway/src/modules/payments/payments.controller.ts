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
  UseGuards,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';

import { Services } from 'src/enums';
import { Public } from '../auth/decorators';
import { JwtAuthGuard } from '../auth/guards';
import { CreateOrderDto } from './dto/create-order.dto';

@Controller('payments')
@ApiTags('Payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Post('create-order')
  @ApiOperation({
    summary: 'Crear nueva orden de pago',
    description:
      'Crea una nueva orden de pago en PayPal con los items especificados. Retorna una URL para que el usuario complete el pago.',
  })
  @ApiCreatedResponse({ description: 'Orden creada exitosamente' })
  @ApiUnauthorizedResponse({ description: 'Invalid token' })
  @ApiBearerAuth()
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
    summary: 'Completar orden de pago',
    description:
      'Endpoint de redirección después del pago exitoso en PayPal. Captura la orden y retorna los detalles del pago.',
  })
  @ApiOkResponse({
    status: HttpStatus.OK,
    description: 'Pago realizado exitosamente',
  })
  @ApiUnprocessableEntityResponse({
    description: 'La orden ya fue capturada anteriormente',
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
    summary: 'Webhook de notificación de pago (HTTPS requerido)',
    description:
      'Recibe notificaciones de PayPal cuando se completa un pago. Procesa el evento PAYMENT.CAPTURE.COMPLETED.',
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

  @Post('webhooks')
  @ApiOperation({
    summary: 'Crear webhook de PayPal (HTTPS requerido)',
    description:
      'Suscribe la aplicación a eventos de pago de PayPal. Se registra automáticamente el endpoint de notificaciones.',
  })
  @ApiCreatedResponse({ description: 'Webhook creado exitosamente' })
  @ApiUnauthorizedResponse({ description: 'Invalid token' })
  @ApiBearerAuth()
  async createWebhook() {
    try {
      return await firstValueFrom(
        this.client.send('payments.createWebhook', {}),
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Get('webhooks')
  @ApiOperation({
    summary: 'Listar webhooks',
    description:
      'Obtiene todos los webhooks registrados en la cuenta de PayPal.',
  })
  @ApiOkResponse({ description: 'Lista de webhooks' })
  @ApiUnauthorizedResponse({ description: 'Invalid token' })
  @ApiBearerAuth()
  async getWebhooks() {
    try {
      return await firstValueFrom(this.client.send('payments.getWebhooks', {}));
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Delete('webhooks/:id')
  @ApiOperation({
    summary: 'Eliminar webhook',
    description:
      'Elimina un webhook específico registrado en PayPal. El ID debe ser válido.',
  })
  @ApiOkResponse({ description: 'Webhook eliminado exitosamente' })
  @ApiUnauthorizedResponse({ description: 'Invalid token' })
  @ApiBearerAuth()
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
