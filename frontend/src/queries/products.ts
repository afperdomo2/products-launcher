import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query';
import { toValue, type MaybeRefOrGetter } from 'vue';
import { productsApi } from '@/api/products';
import type { CreateProductDto, UpdateProductDto } from '@/types';

export const productKeys = {
  all: ['products'] as const,
  catalog: (limit: number) =>
    [...productKeys.all, 'catalog', { limit }] as const,
  adminLists: () => [...productKeys.all, 'admin'] as const,
  adminList: (page: number, limit: number) =>
    [...productKeys.adminLists(), { page, limit }] as const,
};

export function useCatalogProductsQuery(limit = 12) {
  return useInfiniteQuery(() => ({
    queryKey: productKeys.catalog(limit),
    queryFn: ({ pageParam }) => productsApi.list(pageParam, limit),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  }));
}

export function useAdminProductsQuery(
  page: MaybeRefOrGetter<number>,
  limit = 10,
  enabled?: MaybeRefOrGetter<boolean>,
) {
  return useQuery(() => {
    const currentPage = toValue(page);
    return {
      queryKey: productKeys.adminList(currentPage, limit),
      queryFn: () => productsApi.adminList(currentPage, limit),
      placeholderData: keepPreviousData,
      enabled: enabled === undefined || toValue(enabled),
    };
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateProductDto) => productsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export interface UpdateProductVariables {
  id: string;
  data: UpdateProductDto;
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: UpdateProductVariables) =>
      productsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => productsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}
