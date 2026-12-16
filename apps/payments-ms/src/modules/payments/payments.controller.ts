import { Controller, HttpException, HttpStatus } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';

import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentNotification } from './interfaces/payment-notification.interface';
import { NotificationsService } from './services/notifications.service';
import { OrdersService } from './services/orders.service';
import { PaymentsService } from './services/payments.service';

@Controller()
export class PaymentsController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly notificationsService: NotificationsService,
    private readonly paymentsService: PaymentsService,
  ) {}

  private async handleRpc<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      if (error instanceof HttpException) {
        const response = error.getResponse();
        const rawMessage =
          typeof response === 'string'
            ? response
            : ((response as any)?.message ?? error.message);
        const message = Array.isArray(rawMessage)
          ? rawMessage.join('. ')
          : rawMessage;
        throw new RpcException({
          statusCode: error.getStatus(),
          message,
        });
      }
      throw new RpcException({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error?.message ?? 'Internal server error',
      });
    }
  }

  private async createPaymentOrder(createOrder: CreateOrderDto) {
    return this.handleRpc(async () => {
      const url = await this.ordersService.createOrder(createOrder);
      return { url };
    });
  }

  @MessagePattern('create.order')
  createOrderMS(@Payload() createOrder: CreateOrderDto) {
    return this.createPaymentOrder(createOrder);
  }

  @MessagePattern('payments.createOrder')
  createOrder(@Payload() createOrder: CreateOrderDto) {
    return this.createPaymentOrder(createOrder);
  }

  @MessagePattern('payments.captureOrder')
  captureOrder(@Payload() data: { token: string }) {
    return this.handleRpc(async () => {
      const order = await this.ordersService.captureOrder(data.token);
      return {
        message: 'Pago realizado exitosamente',
        data: {
          orderId: order.id,
          status: order.status,
          payer: order.payer,
        },
      };
    });
  }

  @MessagePattern('payments.paymentNotification')
  async paymentNotification(@Payload() body: PaymentNotification) {
    if (body?.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
      await this.paymentsService.processPayment(body);
    }
    return { received: true };
  }

  @MessagePattern('payments.createWebhook')
  createWebhook() {
    return this.handleRpc(async () => {
      const webhook = await this.notificationsService.createWebhook();
      return { webhook };
    });
  }

  @MessagePattern('payments.getWebhooks')
  getWebhooks() {
    return this.handleRpc(() => this.notificationsService.getWebhooks());
  }

  @MessagePattern('payments.deleteWebhook')
  deleteWebhook(@Payload() data: { id: string }) {
    return this.handleRpc(async () => {
      await this.notificationsService.deleteWebhook(data.id);
      return { message: 'Webhook eliminado exitosamente' };
    });
  }
}
