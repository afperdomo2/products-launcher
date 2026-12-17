import { HttpException, HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';

import { PaymentsController } from './payments.controller';

const expectRpcError = async (
  promise: Promise<unknown>,
  statusCode: number,
  message: string,
) => {
  let error: any;
  try {
    await promise;
  } catch (err) {
    error = err;
  }
  expect(error).toBeInstanceOf(RpcException);
  expect(error.getError()).toEqual({ statusCode, message });
};

describe('PaymentsController', () => {
  let controller: PaymentsController;
  let ordersService: Record<string, jest.Mock>;
  let notificationsService: Record<string, jest.Mock>;
  let paymentsService: Record<string, jest.Mock>;

  const createOrderDto = {
    orderId: 'order-1',
    currency: 'USD',
    items: [{ name: 'Producto 1', price: 10, quantity: 1 }],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    ordersService = { createOrder: jest.fn(), captureOrder: jest.fn() };
    notificationsService = {
      createWebhook: jest.fn(),
      getWebhooks: jest.fn(),
      deleteWebhook: jest.fn(),
    };
    paymentsService = { processPayment: jest.fn() };
    controller = new PaymentsController(
      ordersService as any,
      notificationsService as any,
      paymentsService as any,
    );
  });

  it('create.order y payments.createOrder crean la orden y devuelven la URL', async () => {
    ordersService.createOrder.mockResolvedValue('https://paypal.test/approve');

    await expect(
      controller.createOrderMS(createOrderDto as any),
    ).resolves.toEqual({ url: 'https://paypal.test/approve' });
    await expect(
      controller.createOrder(createOrderDto as any),
    ).resolves.toEqual({ url: 'https://paypal.test/approve' });

    expect(ordersService.createOrder).toHaveBeenCalledTimes(2);
    expect(ordersService.createOrder).toHaveBeenNthCalledWith(
      1,
      createOrderDto,
    );
    expect(ordersService.createOrder).toHaveBeenNthCalledWith(
      2,
      createOrderDto,
    );
  });

  it('captureOrder devuelve el mensaje y los datos del pago capturado', async () => {
    ordersService.captureOrder.mockResolvedValue({
      id: 'paypal-order-1',
      status: 'COMPLETED',
      payer: { email_address: 'ana@example.com' },
    });

    const result = await controller.captureOrder({ token: 'token-123' });

    expect(ordersService.captureOrder).toHaveBeenCalledWith('token-123');
    expect(result).toEqual({
      message: 'Pago realizado exitosamente',
      data: {
        orderId: 'paypal-order-1',
        status: 'COMPLETED',
        payer: { email_address: 'ana@example.com' },
      },
    });
  });

  it('paymentNotification procesa solo eventos PAYMENT.CAPTURE.COMPLETED', async () => {
    const completed = {
      event_type: 'PAYMENT.CAPTURE.COMPLETED',
      resource: { id: 'capture-1' },
    } as any;
    paymentsService.processPayment.mockResolvedValue(undefined);

    await expect(controller.paymentNotification(completed)).resolves.toEqual({
      received: true,
    });
    expect(paymentsService.processPayment).toHaveBeenCalledWith(completed);

    paymentsService.processPayment.mockClear();
    await expect(
      controller.paymentNotification({
        event_type: 'PAYMENT.CAPTURE.DENIED',
      } as any),
    ).resolves.toEqual({ received: true });
    expect(paymentsService.processPayment).not.toHaveBeenCalled();
  });

  it('createWebhook devuelve el webhook creado envuelto en { webhook }', async () => {
    const webhook = { id: 'WH-1' };
    notificationsService.createWebhook.mockResolvedValue(webhook);

    await expect(controller.createWebhook()).resolves.toEqual({ webhook });
  });

  it('getWebhooks devuelve la lista de webhooks', async () => {
    const webhooks = { webhooks: [{ id: 'WH-1' }] };
    notificationsService.getWebhooks.mockResolvedValue(webhooks);

    await expect(controller.getWebhooks()).resolves.toEqual(webhooks);
  });

  it('deleteWebhook elimina el webhook y devuelve el mensaje', async () => {
    notificationsService.deleteWebhook.mockResolvedValue(undefined);

    await expect(controller.deleteWebhook({ id: 'WH-1' })).resolves.toEqual({
      message: 'Webhook eliminado exitosamente',
    });
    expect(notificationsService.deleteWebhook).toHaveBeenCalledWith('WH-1');
  });

  it('propaga RpcException sin envolverla', async () => {
    const original = new RpcException({
      statusCode: HttpStatus.CONFLICT,
      message: 'Conflict',
    });
    ordersService.createOrder.mockRejectedValue(original);

    await expect(controller.createOrder(createOrderDto as any)).rejects.toBe(
      original,
    );
  });

  it('mapea HttpException con respuesta string a RpcException', async () => {
    ordersService.createOrder.mockRejectedValue(
      new HttpException('PayPal no disponible', HttpStatus.BAD_GATEWAY),
    );

    await expectRpcError(
      controller.createOrder(createOrderDto as any),
      HttpStatus.BAD_GATEWAY,
      'PayPal no disponible',
    );
  });

  it('mapea HttpException con message array uniendo los mensajes', async () => {
    ordersService.captureOrder.mockRejectedValue(
      new HttpException({ message: ['uno', 'dos'] }, 422),
    );

    await expectRpcError(
      controller.captureOrder({ token: 'token-123' }),
      422,
      'uno. dos',
    );
  });

  it('mapea HttpException con objeto { message } a RpcException', async () => {
    notificationsService.deleteWebhook.mockRejectedValue(
      new HttpException(
        { statusCode: 404, message: 'No existe' },
        HttpStatus.NOT_FOUND,
      ),
    );

    await expectRpcError(
      controller.deleteWebhook({ id: 'WH-1' }),
      HttpStatus.NOT_FOUND,
      'No existe',
    );
  });

  it('envuelve errores genéricos en RpcException INTERNAL_SERVER_ERROR', async () => {
    notificationsService.getWebhooks.mockRejectedValue(new Error('boom'));

    await expectRpcError(
      controller.getWebhooks(),
      HttpStatus.INTERNAL_SERVER_ERROR,
      'boom',
    );
  });

  it('usa un mensaje por defecto si el error genérico no trae message', async () => {
    notificationsService.createWebhook.mockRejectedValue({});

    await expectRpcError(
      controller.createWebhook(),
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Internal server error',
    );
  });
});
