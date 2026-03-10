import api from './axios';
import type { CreateOrderDto, Order, OrderStatus, PaginatedResponse } from '@/types';

export const ordersApi = {
  list(page = 1, limit = 10, status?: OrderStatus): Promise<PaginatedResponse<Order>> {
    return api
      .get('/orders', { params: { page, limit, ...(status ? { status } : {}) } })
      .then((r) => r.data);
  },
  get(id: string): Promise<Order> {
    return api.get(`/orders/${id}`).then((r) => r.data);
  },
  create(dto: CreateOrderDto): Promise<Order> {
    return api.post('/orders', dto).then((r) => r.data);
  },
  changeStatus(id: string, status: OrderStatus): Promise<Order> {
    return api.patch(`/orders/${id}`, { status }).then((r) => r.data);
  },
};
