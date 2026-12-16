import api from './axios';
import type {
  CapturePaymentResponse,
  CreatePaymentOrderDto,
  CreatePaymentOrderResponse,
} from '@/types';

export const paymentsApi = {
  createOrder(dto: CreatePaymentOrderDto): Promise<CreatePaymentOrderResponse> {
    return api
      .post<CreatePaymentOrderResponse>('/payments/create-order', dto)
      .then((r) => r.data);
  },

  captureOrder(token: string): Promise<CapturePaymentResponse> {
    return api
      .get<CapturePaymentResponse>('/payments/complete-order', {
        params: { token },
      })
      .then((r) => r.data);
  },
};
