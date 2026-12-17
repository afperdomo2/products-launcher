import { HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { of, throwError } from 'rxjs';

import { OrderStatus, Role } from '@app/common';
import { OrdersService } from './orders.service';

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

describe('OrdersService', () => {
  let service: OrdersService;
  let orderMock: Record<string, jest.Mock>;
  let clientMock: { send: jest.Mock; emit: jest.Mock };
  let loggerMock: { log: jest.Mock; error: jest.Mock; warn: jest.Mock };

  const product1 = {
    id: 'product-1',
    name: 'Producto 1',
    price: 10,
    stock: 5,
  };
  const product2 = {
    id: 'product-2',
    name: 'Producto 2',
    price: 2.5,
    stock: 3,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    clientMock = { send: jest.fn(), emit: jest.fn() };
    service = new OrdersService(clientMock as any);
    orderMock = {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
    Object.defineProperty(service, 'order', {
      value: orderMock,
      configurable: true,
    });
    loggerMock = {
      log: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    };
    (service as any).logger = loggerMock;
  });

  describe('create', () => {
    const dto = {
      userId: 'user-1',
      items: [
        { productId: 'product-1', quantity: 2 },
        { productId: 'product-2', quantity: 3 },
      ],
    } as any;

    it('valida productos, calcula totales y crea la orden con sus ítems', async () => {
      clientMock.send.mockReturnValue(of([product1, product2]));
      orderMock.create.mockResolvedValue({
        id: 'order-1',
        userId: 'user-1',
        totalAmount: 27.5,
        totalItems: 5,
        OrderItem: [
          { price: 10, quantity: 2, productId: 'product-1' },
          { price: 2.5, quantity: 3, productId: 'product-2' },
        ],
      });

      const result = await service.create(dto);

      expect(clientMock.send).toHaveBeenCalledWith(
        { cmd: 'validateProducts' },
        ['product-1', 'product-2'],
      );
      expect(orderMock.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          totalAmount: 27.5,
          totalItems: 5,
          OrderItem: {
            createMany: {
              data: [
                { quantity: 2, productId: 'product-1', price: 10 },
                { quantity: 3, productId: 'product-2', price: 2.5 },
              ],
            },
          },
        },
        include: {
          OrderItem: {
            select: { price: true, quantity: true, productId: true },
          },
        },
      });
      expect(result).toEqual({
        id: 'order-1',
        userId: 'user-1',
        totalAmount: 27.5,
        totalItems: 5,
        OrderItem: [
          {
            price: 10,
            quantity: 2,
            productId: 'product-1',
            product: 'Producto 1',
          },
          {
            price: 2.5,
            quantity: 3,
            productId: 'product-2',
            product: 'Producto 2',
          },
        ],
      });
    });

    it('lanza NOT_FOUND si un ítem referencia un producto inexistente', async () => {
      clientMock.send.mockReturnValue(of([product1]));
      const missingProductDto = {
        userId: 'user-1',
        items: [{ productId: 'product-2', quantity: 1 }],
      } as any;

      await expectRpcError(
        service.create(missingProductDto),
        HttpStatus.NOT_FOUND,
        'Product #product-2 not found',
      );
      expect(orderMock.create).not.toHaveBeenCalled();
    });

    it('lanza BAD_REQUEST si no hay stock suficiente', async () => {
      clientMock.send.mockReturnValue(of([product1]));

      await expectRpcError(
        service.create({
          userId: 'user-1',
          items: [{ productId: 'product-1', quantity: 6 }],
        } as any),
        HttpStatus.BAD_REQUEST,
        'Insufficient stock for product "Producto 1". Available: 5, requested: 6',
      );
      expect(orderMock.create).not.toHaveBeenCalled();
    });

    it('envuelve errores de comunicación en RpcException BAD_REQUEST', async () => {
      clientMock.send.mockReturnValue(throwError(() => new Error('NATS down')));

      await expectRpcError(
        service.create(dto),
        HttpStatus.BAD_REQUEST,
        'NATS down',
      );
    });
  });

  describe('findAll', () => {
    it('un ADMIN ve todos los pedidos sin filtrar por userId', async () => {
      orderMock.count.mockResolvedValue(2);
      orderMock.findMany.mockResolvedValue([{ id: 'order-1' }]);

      const result = await service.findAll({
        page: 1,
        limit: 10,
        status: OrderStatus.PENDING,
        userId: 'admin-1',
        role: Role.ADMIN,
      } as any);

      expect(orderMock.count).toHaveBeenCalledWith({
        where: { status: OrderStatus.PENDING },
      });
      const findManyArgs = orderMock.findMany.mock.calls[0][0];
      expect(findManyArgs.where).toEqual({ status: OrderStatus.PENDING });
      expect(findManyArgs.where).not.toHaveProperty('userId');
      expect(findManyArgs).toEqual(
        expect.objectContaining({
          take: 10,
          skip: 0,
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(result).toEqual({
        meta: { page: 1, totalRows: 2, totalPages: 1 },
        data: [{ id: 'order-1' }],
      });
    });

    it('un CUSTOMER solo ve sus pedidos y respeta la paginación', async () => {
      orderMock.count.mockResolvedValue(6);
      orderMock.findMany.mockResolvedValue([]);

      const result = await service.findAll({
        page: 2,
        limit: 5,
        userId: 'user-1',
        role: Role.CUSTOMER,
      } as any);

      expect(orderMock.count).toHaveBeenCalledWith({
        where: { status: undefined, userId: 'user-1' },
      });
      expect(orderMock.findMany).toHaveBeenCalledWith({
        where: { status: undefined, userId: 'user-1' },
        take: 5,
        skip: 5,
        orderBy: { createdAt: 'desc' },
      });
      expect(result.meta).toEqual({ page: 2, totalRows: 6, totalPages: 2 });
    });

    it('si el rol no es ADMIN y falta userId usa un UUID sentinela', async () => {
      orderMock.count.mockResolvedValue(0);
      orderMock.findMany.mockResolvedValue([]);

      await service.findAll({ page: 1, limit: 10 } as any);

      expect(orderMock.count).toHaveBeenCalledWith({
        where: {
          status: undefined,
          userId: '00000000-0000-0000-0000-000000000000',
        },
      });
    });
  });

  describe('findOne', () => {
    const order = {
      id: 'order-1',
      userId: 'user-1',
      status: OrderStatus.PENDING,
      OrderItem: [{ productId: 'product-1', price: 10, quantity: 2 }],
      PaidOrder: null,
    };

    it('lanza NOT_FOUND si el pedido no existe', async () => {
      orderMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.findOne({ id: 'order-1', userId: 'user-1' } as any),
        HttpStatus.NOT_FOUND,
        'Order not found',
      );
      expect(clientMock.send).not.toHaveBeenCalled();
    });

    it('lanza NOT_FOUND si un CUSTOMER intenta ver un pedido ajeno', async () => {
      orderMock.findUnique.mockResolvedValue(order);

      await expectRpcError(
        service.findOne({
          id: 'order-1',
          userId: 'other-user',
          role: Role.CUSTOMER,
        } as any),
        HttpStatus.NOT_FOUND,
        'Order not found',
      );
      expect(clientMock.send).not.toHaveBeenCalled();
    });

    it('permite a un ADMIN ver cualquier pedido y adjunta el nombre del producto', async () => {
      orderMock.findUnique.mockResolvedValue(order);
      clientMock.send.mockReturnValue(of([product1]));

      const result = await service.findOne({
        id: 'order-1',
        userId: 'admin-1',
        role: Role.ADMIN,
      } as any);

      expect(orderMock.findUnique).toHaveBeenCalledWith({
        where: { id: 'order-1' },
        include: {
          OrderItem: {
            select: { productId: true, price: true, quantity: true },
          },
          PaidOrder: {
            select: { paymentId: true, totalPaid: true, currency: true },
          },
        },
      });
      expect(clientMock.send).toHaveBeenCalledWith(
        { cmd: 'validateProducts' },
        ['product-1'],
      );
      expect(result.OrderItem).toEqual([
        {
          productId: 'product-1',
          price: 10,
          quantity: 2,
          product: 'Producto 1',
        },
      ]);
    });

    it('permite a un CUSTOMER ver su propio pedido', async () => {
      orderMock.findUnique.mockResolvedValue(order);
      clientMock.send.mockReturnValue(of([product1]));

      const result = await service.findOne({
        id: 'order-1',
        userId: 'user-1',
        role: Role.CUSTOMER,
      } as any);

      expect(result.id).toBe('order-1');
      expect(result.OrderItem[0].product).toBe('Producto 1');
    });
  });

  describe('changeStatus', () => {
    it('consulta el pedido como ADMIN y no actualiza si el estado es el mismo', async () => {
      const existing = { id: 'order-1', status: OrderStatus.PAID };
      jest.spyOn(service, 'findOne').mockResolvedValue(existing as any);

      const result = await service.changeStatus({
        id: 'order-1',
        status: OrderStatus.PAID,
      } as any);

      expect(service.findOne).toHaveBeenCalledWith({
        id: 'order-1',
        role: Role.ADMIN,
      });
      expect(orderMock.update).not.toHaveBeenCalled();
      expect(result).toBe(existing);
    });

    it('actualiza el estado si es diferente', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue({
        id: 'order-1',
        status: OrderStatus.PENDING,
      } as any);
      orderMock.update.mockResolvedValue({
        id: 'order-1',
        status: OrderStatus.PAID,
      });

      const result = await service.changeStatus({
        id: 'order-1',
        status: OrderStatus.PAID,
      } as any);

      expect(service.findOne).toHaveBeenCalledWith({
        id: 'order-1',
        role: Role.ADMIN,
      });
      expect(orderMock.update).toHaveBeenCalledWith({
        where: { id: 'order-1' },
        data: { status: OrderStatus.PAID },
      });
      expect(result).toEqual({ id: 'order-1', status: OrderStatus.PAID });
    });
  });

  describe('createPaymentOrder', () => {
    const orderWithProducts = {
      id: 'order-1',
      totalAmount: 20,
      totalItems: 2,
      status: 'PENDING',
      paid: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      OrderItem: [
        {
          product: 'Producto 1',
          productId: 'product-1',
          quantity: 2,
          price: 10,
        },
      ],
    };

    it('envía la orden de pago a payments-ms y devuelve la URL', async () => {
      clientMock.send.mockReturnValue(
        of({ url: 'https://paypal.test/checkout' }),
      );

      const result = await service.createPaymentOrder(orderWithProducts as any);

      expect(clientMock.send).toHaveBeenCalledWith('create.order', {
        orderId: 'order-1',
        currency: 'USD',
        items: [{ name: 'Producto 1', quantity: 2, price: 10 }],
      });
      expect(result).toEqual({ url: 'https://paypal.test/checkout' });
    });

    it('devuelve url null y el mensaje si falla la creación del pago', async () => {
      clientMock.send.mockReturnValue(
        throwError(() => new Error('paypal down')),
      );

      const result = await service.createPaymentOrder(orderWithProducts as any);

      expect(result).toEqual({ url: null, message: 'paypal down' });
      expect(loggerMock.error).toHaveBeenCalled();
    });
  });

  describe('processPaidOrder', () => {
    it('marca la orden como PAID y registra el PaidOrder', async () => {
      orderMock.update.mockResolvedValue({});

      await service.processPaidOrder({
        orderId: 'order-1',
        paymentId: 'payment-1',
        totalPaid: 27.5,
        currency: 'USD',
      } as any);

      expect(orderMock.update).toHaveBeenCalledWith({
        where: { id: 'order-1' },
        data: {
          status: 'PAID',
          paid: true,
          PaidOrder: {
            create: {
              paymentId: 'payment-1',
              totalPaid: 27.5,
              currency: 'USD',
            },
          },
        },
      });
      expect(loggerMock.log).toHaveBeenCalledWith('Order updated to PAID');
    });
  });
});
