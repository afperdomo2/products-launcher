import { OrdersController } from './orders.controller';

describe('OrdersController', () => {
  let controller: OrdersController;
  let ordersService: Record<string, jest.Mock>;

  beforeEach(() => {
    ordersService = {
      create: jest.fn(),
      createPaymentOrder: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      changeStatus: jest.fn(),
      processPaidOrder: jest.fn(),
    };
    controller = new OrdersController(ordersService as any);
  });

  it('create crea la orden y luego genera el pago', async () => {
    const dto = { userId: 'user-1', items: [] } as any;
    const order = { id: 'order-1', OrderItem: [] } as any;
    const payment = { url: 'https://paypal.test/checkout' };
    ordersService.create.mockResolvedValue(order);
    ordersService.createPaymentOrder.mockResolvedValue(payment);

    await expect(controller.create(dto)).resolves.toEqual({ order, payment });
    expect(ordersService.create).toHaveBeenCalledWith(dto);
    expect(ordersService.createPaymentOrder).toHaveBeenCalledWith(order);
  });

  it('findAll delega los filtros en el servicio', () => {
    const filters = { page: 1, limit: 10 } as any;
    ordersService.findAll.mockReturnValue('orders');

    expect(controller.findAll(filters)).toBe('orders');
    expect(ordersService.findAll).toHaveBeenCalledWith(filters);
  });

  it('findOne delega en el servicio', () => {
    const dto = { id: 'order-1', userId: 'user-1' } as any;
    ordersService.findOne.mockReturnValue('order');

    expect(controller.findOne(dto)).toBe('order');
    expect(ordersService.findOne).toHaveBeenCalledWith(dto);
  });

  it('changeStatus delega en el servicio', () => {
    const dto = { id: 'order-1', status: 'PAID' } as any;
    ordersService.changeStatus.mockReturnValue('updated');

    expect(controller.changeStatus(dto)).toBe('updated');
    expect(ordersService.changeStatus).toHaveBeenCalledWith(dto);
  });

  it('paidOrder procesa el evento payment.created', async () => {
    const dto = {
      orderId: 'order-1',
      paymentId: 'payment-1',
      totalPaid: 10,
      currency: 'USD',
    } as any;
    ordersService.processPaidOrder.mockResolvedValue(undefined);

    await controller.paidOrder(dto);
    expect(ordersService.processPaidOrder).toHaveBeenCalledWith(dto);
  });
});
