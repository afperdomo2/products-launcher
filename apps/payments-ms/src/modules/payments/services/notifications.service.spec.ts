import { NotFoundException } from '@nestjs/common';
import { of, throwError } from 'rxjs';

import { envs } from 'src/config';
import { createAxiosConfig } from '../helpers/http.helper';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let httpServiceMock: { post: jest.Mock; get: jest.Mock; delete: jest.Mock };
  let authServiceMock: { generateAccessToken: jest.Mock };
  let loggerMock: { log: jest.Mock; error: jest.Mock; warn: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    httpServiceMock = { post: jest.fn(), get: jest.fn(), delete: jest.fn() };
    authServiceMock = { generateAccessToken: jest.fn() };
    authServiceMock.generateAccessToken.mockResolvedValue('access-token');
    service = new NotificationsService(
      httpServiceMock as any,
      authServiceMock as any,
    );
    loggerMock = { log: jest.fn(), error: jest.fn(), warn: jest.fn() };
    (service as any).logger = loggerMock;
  });

  describe('createWebhook', () => {
    it('crea el webhook de PayPal apuntando al gateway', async () => {
      const webhook = {
        id: 'WH-1',
        url: `${envs.baseUrl}/payments/payment-notification`,
      };
      httpServiceMock.post.mockReturnValue(of({ data: webhook }));

      const result = await service.createWebhook();

      expect(authServiceMock.generateAccessToken).toHaveBeenCalled();
      expect(httpServiceMock.post).toHaveBeenCalledWith(
        `${envs.paypal.baseUrl}/v1/notifications/webhooks`,
        {
          url: `${envs.baseUrl}/payments/payment-notification`,
          event_types: [{ name: 'PAYMENT.CAPTURE.COMPLETED' }],
        },
        createAxiosConfig('access-token'),
      );
      expect(result).toEqual(webhook);
      expect(loggerMock.log).toHaveBeenCalledWith(
        'Webhook de PayPal creado exitosamente.',
      );
    });

    it('lanza un error genérico si falla la creación del webhook', async () => {
      httpServiceMock.post.mockReturnValue(
        throwError(() => new Error('paypal error')),
      );

      await expect(service.createWebhook()).rejects.toThrow(
        'Error during HTTP request',
      );
      expect(loggerMock.error).toHaveBeenCalledWith(
        'Error during HTTP request:',
        'paypal error',
      );
    });
  });

  describe('getWebhooks', () => {
    it('obtiene la lista de webhooks de PayPal', async () => {
      const webhooks = { webhooks: [{ id: 'WH-1' }] };
      httpServiceMock.get.mockReturnValue(of({ data: webhooks }));

      const result = await service.getWebhooks();

      expect(httpServiceMock.get).toHaveBeenCalledWith(
        `${envs.paypal.baseUrl}/v1/notifications/webhooks`,
        createAxiosConfig('access-token'),
      );
      expect(result).toEqual(webhooks);
      expect(loggerMock.log).toHaveBeenCalledWith(
        'Lista de webhooks obtenida exitosamente.',
      );
    });

    it('lanza un error genérico si falla la consulta de webhooks', async () => {
      httpServiceMock.get.mockReturnValue(
        throwError(() => new Error('paypal error')),
      );

      await expect(service.getWebhooks()).rejects.toThrow(
        'Error during HTTP request',
      );
    });
  });

  describe('deleteWebhook', () => {
    it('elimina el webhook indicado en PayPal', async () => {
      httpServiceMock.delete.mockReturnValue(of({ data: {} }));

      await expect(service.deleteWebhook('WH-1')).resolves.toBeUndefined();

      expect(httpServiceMock.delete).toHaveBeenCalledWith(
        `${envs.paypal.baseUrl}/v1/notifications/webhooks/WH-1`,
        createAxiosConfig('access-token'),
      );
      expect(loggerMock.log).toHaveBeenCalledWith(
        'Webhook con ID WH-1 eliminado exitosamente.',
      );
    });

    it('lanza NotFoundException si PayPal responde 404', async () => {
      httpServiceMock.delete.mockReturnValue(
        throwError(() => ({ response: { status: 404 } })),
      );

      await expect(service.deleteWebhook('WH-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.deleteWebhook('WH-1')).rejects.toThrow(
        'Webhook con ID WH-1 no encontrado.',
      );
      expect(loggerMock.warn).toHaveBeenCalledWith(
        'Webhook con ID WH-1 no encontrado.',
      );
    });

    it('lanza un error genérico ante otros fallos al eliminar', async () => {
      httpServiceMock.delete.mockReturnValue(
        throwError(() => ({ response: { status: 500 }, message: 'paypal' })),
      );

      await expect(service.deleteWebhook('WH-1')).rejects.toThrow(
        'Error during HTTP request',
      );
    });
  });
});
