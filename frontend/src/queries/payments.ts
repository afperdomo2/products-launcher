import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { ordersApi } from '@/api/orders';
import { paymentsApi } from '@/api/payments';
import type { CreatePaymentOrderDto, Order, PaymentItem } from '@/types';
import { orderKeys } from './orders';

export function usePayOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (order: Order) => {
      const fullOrder = await queryClient.fetchQuery({
        queryKey: orderKeys.detail(order.id),
        queryFn: () => ordersApi.get(order.id),
      });

      const items: PaymentItem[] =
        fullOrder.OrderItem?.map((item) => ({
          name: item.product ?? `Producto #${item.productId}`,
          price: item.price,
          quantity: item.quantity,
        })) ?? [];

      if (items.length === 0) {
        throw new Error(
          'No se encontraron artículos en el pedido. Intenta de nuevo.',
        );
      }

      const dto: CreatePaymentOrderDto = {
        orderId: fullOrder.id,
        currency: 'USD',
        items,
      };

      const { url } = await paymentsApi.createOrder(dto);
      return url;
    },
  });
}

export function useCapturePaymentMutation() {
  return useMutation({
    mutationFn: (token: string) => paymentsApi.captureOrder(token),
  });
}
