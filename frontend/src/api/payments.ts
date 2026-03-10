import axios from 'axios';
import type {
  CapturePaymentResponse,
  CreatePaymentOrderDto,
  CreatePaymentOrderResponse,
  PaymentsApiError,
} from '@/types';

const paymentsAxios = axios.create({
  baseURL: import.meta.env.VITE_PAYMENTS_URL ?? 'http://localhost:3003',
});

paymentsAxios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

paymentsAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data as PaymentsApiError | undefined;

    if (data?.message) {
      return Promise.reject(new PaymentsError(data.statusCode, data.message));
    }

    return Promise.reject(
      new PaymentsError(
        error.response?.status ?? 500,
        'Error al conectar con el servicio de pagos',
      ),
    );
  },
);

export class PaymentsError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'PaymentsError';
  }
}

export const paymentsApi = {
  createOrder(dto: CreatePaymentOrderDto): Promise<CreatePaymentOrderResponse> {
    return paymentsAxios
      .post<CreatePaymentOrderResponse>('/api/payments/create-order', dto)
      .then((r) => r.data);
  },

  captureOrder(token: string): Promise<CapturePaymentResponse> {
    return paymentsAxios
      .get<CapturePaymentResponse>('/api/payments/complete-order', {
        params: { token },
      })
      .then((r) => r.data);
  },
};
