import {
  HttpException,
  HttpStatus,
  UnprocessableEntityException,
} from '@nestjs/common';
import { of, throwError } from 'rxjs';

import { envs } from 'src/config';
import { createOrderPayload } from '../helpers/orders.helper';
import { OrdersService } from './orders.service';

describe('OrdersService (PayPal)', () => {
  let service: OrdersService;
  let httpServiceMock: { post: jest.Mock };
  let authServiceMock: { generateAccessToken: jest.Mock };
  let loggerMock: { log: jest.Mock; error: jest.Mock; warn: jest.Mock };

  const createOrderDto = {
    orderId: 'order-1',
    currency: 'USD',
    items: [
      { name: 'Producto 1', price: 10.5, quantity: 2 },
      { name: 'Producto 2', price: 3, quantity: 1 },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    httpServiceMock = { post: jest.fn() };
    authServiceMock = { generateAccessToken: jest.fn() };
    authServiceMock.generateAccessToken.mockResolvedValue('access-token');
    service = new OrdersService(httpServiceMock as any, authServiceMock as any);
    loggerMock = { log: jest.fn(), error: jest.fn(), warn: jest.fn() };
    (service as any).logger = loggerMock;
  });

  describe('createOrder', () => {
    it('crea la orden en PayPal y devuelve el link payer-action', async () => {
      httpServiceMock.post.mockReturnValue(
        of({
          data: {
            links: [
              { rel: 'self', href: 'https://paypal.test/self' },
              {
                rel: 'payer-action',
                href: 'https://paypal.test/approve',
              },
            ],
          },
        }),
      );

      const url = await service.createOrder(createOrderDto as any);

      expect(authServiceMock.generateAccessToken).toHaveBeenCalled();
      expect(httpServiceMock.post).toHaveBeenCalledWith(
        `${envs.paypal.baseUrl}/v2/checkout/orders`,
        createOrderPayload(createOrderDto as any),
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer access-token',
          },
        },
      );
      expect(url).toBe('https://paypal.test/approve');
      expect(loggerMock.log).toHaveBeenCalledWith(
        'Orden de PayPal creada exitosamente.',
      );
    });

    it('lanza HttpException BAD_GATEWAY si falla la creación en PayPal', async () => {
      httpServiceMock.post.mockReturnValue(
        throwError(() => new Error('paypal down')),
      );

      let error: any;
      try {
        await service.createOrder(createOrderDto as any);
      } catch (err) {
        error = err;
      }

      expect(error).toBeInstanceOf(HttpException);
      expect(error.getStatus()).toBe(HttpStatus.BAD_GATEWAY);
      expect(error.message).toBe(
        'Error al procesar el pago. Por favor, intente de nuevo más tarde',
      );
      expect(loggerMock.error).toHaveBeenCalled();
    });
  });

  describe('captureOrder', () => {
    const capturedOrder = {
      id: 'paypal-order-1',
      status: 'COMPLETED',
      payer: { email_address: 'ana@example.com' },
    };

    it('captura la orden en PayPal y devuelve los datos', async () => {
      httpServiceMock.post.mockReturnValue(of({ data: capturedOrder }));

      const result = await service.captureOrder('paypal-order-1');

      expect(httpServiceMock.post).toHaveBeenCalledWith(
        `${envs.paypal.baseUrl}/v2/checkout/orders/paypal-order-1/capture`,
        {},
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer access-token',
          },
        },
      );
      expect(result).toEqual(capturedOrder);
      expect(loggerMock.log).toHaveBeenCalledWith(
        'Orden de PayPal capturada exitosamente.',
      );
    });

    it('lanza UnprocessableEntityException si la orden ya fue capturada', async () => {
      httpServiceMock.post.mockReturnValue(
        throwError(() => ({
          response: {
            data: { details: [{ issue: 'ORDER_ALREADY_CAPTURED' }] },
          },
        })),
      );

      await expect(
        service.captureOrder('paypal-order-1'),
      ).rejects.toBeInstanceOf(UnprocessableEntityException);
      await expect(service.captureOrder('paypal-order-1')).rejects.toThrow(
        'La orden ya fue capturada anteriormente.',
      );
      expect(loggerMock.warn).toHaveBeenCalledWith(
        'La orden ya fue capturada.',
      );
    });

    it('lanza HttpException INTERNAL_SERVER_ERROR ante otros errores de PayPal', async () => {
      httpServiceMock.post.mockReturnValue(
        throwError(() => ({
          response: { data: { details: [{ issue: 'OTHER' }] } },
        })),
      );

      let error: any;
      try {
        await service.captureOrder('paypal-order-1');
      } catch (err) {
        error = err;
      }

      expect(error).toBeInstanceOf(HttpException);
      expect(error.getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(error.message).toBe('Error al capturar la orden');
      expect(loggerMock.error).toHaveBeenCalled();
    });
  });
});
