import { envs } from 'src/config';
import { createOrderPayload } from './orders.helper';

describe('createOrderPayload', () => {
  it('construye el payload de PayPal con ítems, totales y URLs de retorno', () => {
    const payload = createOrderPayload({
      orderId: 'order-1',
      currency: 'USD',
      items: [
        { name: 'Producto 1', price: 10.5, quantity: 2 },
        { name: 'Producto 2', price: 3, quantity: 1 },
      ],
    } as any);

    expect(payload).toEqual({
      intent: 'CAPTURE',
      purchase_units: [
        {
          custom_id: 'order-1',
          description: 'Compra de productos',
          items: [
            {
              name: 'Producto 1',
              quantity: 2,
              unit_amount: { currency_code: 'USD', value: 10.5 },
            },
            {
              name: 'Producto 2',
              quantity: 1,
              unit_amount: { currency_code: 'USD', value: 3 },
            },
          ],
          amount: {
            currency_code: 'USD',
            value: 24,
            breakdown: {
              item_total: { currency_code: 'USD', value: 24 },
            },
          },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            payment_method_preference: 'IMMEDIATE_PAYMENT_REQUIRED',
            brand_name: 'POWER SHOP INC',
            locale: 'en-US',
            landing_page: 'LOGIN',
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
            return_url: envs.frontendReturnUrl,
            cancel_url: envs.frontendCancelUrl,
          },
        },
      },
    });
  });
});
