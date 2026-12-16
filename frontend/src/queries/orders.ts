import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query';
import { toValue, type MaybeRefOrGetter } from 'vue';
import { ordersApi } from '@/api/orders';
import type { CreateOrderDto, OrderStatus } from '@/types';

export const orderKeys = {
  all: ['orders'] as const,
  lists: () => [...orderKeys.all, 'list'] as const,
  list: (page: number, limit: number, status?: OrderStatus) =>
    [...orderKeys.lists(), { page, limit, status: status ?? null }] as const,
  detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
};

export function useOrdersQuery(
  page: MaybeRefOrGetter<number>,
  limit = 10,
  status?: MaybeRefOrGetter<OrderStatus | undefined>,
) {
  return useQuery(() => {
    const currentPage = toValue(page);
    const currentStatus = toValue(status);
    return {
      queryKey: orderKeys.list(currentPage, limit, currentStatus),
      queryFn: () => ordersApi.list(currentPage, limit, currentStatus),
      placeholderData: keepPreviousData,
    };
  });
}

export function useCreateOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateOrderDto) => ordersApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}

export interface ChangeOrderStatusVariables {
  id: string;
  status: OrderStatus;
}

export function useChangeOrderStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: ChangeOrderStatusVariables) =>
      ordersApi.changeStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}
