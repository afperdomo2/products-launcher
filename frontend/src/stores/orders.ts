import { defineStore } from 'pinia';
import { ref } from 'vue';
import { ordersApi } from '@/api/orders';
import type { CreateOrderDto, Order, OrderStatus, PaginatedResponse } from '@/types';

export const useOrdersStore = defineStore('orders', () => {
  const orders = ref<Order[]>([]);
  const meta = ref<PaginatedResponse<Order>['meta'] | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchAll(page = 1, limit = 10, status?: OrderStatus) {
    loading.value = true;
    error.value = null;
    try {
      const res = await ordersApi.list(page, limit, status);
      orders.value = res.data;
      meta.value = res.meta;
    } catch (e: any) {
      error.value = e.response?.data?.message ?? 'Failed to load orders';
    } finally {
      loading.value = false;
    }
  }

  async function create(dto: CreateOrderDto) {
    const order = await ordersApi.create(dto);
    orders.value.unshift(order);
    return order;
  }

  async function changeStatus(id: string, status: OrderStatus) {
    const updated = await ordersApi.changeStatus(id, status);
    const idx = orders.value.findIndex((o) => o.id === id);
    if (idx !== -1) orders.value[idx] = updated;
    return updated;
  }

  return { orders, meta, loading, error, fetchAll, create, changeStatus };
});
