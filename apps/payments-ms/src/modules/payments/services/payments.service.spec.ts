import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let clientMock: { emit: jest.Mock; send: jest.Mock };
  let loggerMock: { log: jest.Mock; error: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    clientMock = { emit: jest.fn(), send: jest.fn() };
    service = new PaymentsService(clientMock as any);
    loggerMock = { log: jest.fn(), error: jest.fn() };
    (service as any).logger = loggerMock;
  });

  it('emite payment.created con los datos extraídos del evento de PayPal', async () => {
    const event = {
      event_type: 'PAYMENT.CAPTURE.COMPLETED',
      summary: 'Payment completed for $ 1999.98 USD',
      resource: {
        id: 'capture-1',
        custom_id: 'order-1',
        amount: { value: '1999.98', currency_code: 'USD' },
      },
    } as any;

    await service.processPayment(event);

    expect(clientMock.emit).toHaveBeenCalledWith('payment.created', {
      orderId: 'order-1',
      paymentId: 'capture-1',
      totalPaid: 1999.98,
      currency: 'USD',
    });
    expect(loggerMock.log).toHaveBeenCalledWith(
      '✅ Payment completed for $ 1999.98 USD',
    );
    expect(loggerMock.log).toHaveBeenCalledWith('🛒 Orden asociada: order-1');
  });
});
