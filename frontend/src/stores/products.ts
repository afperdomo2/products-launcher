import { defineStore } from 'pinia';
import { ref } from 'vue';
import { productsApi } from '@/api/products';
import type {
  PaginatedResponse,
  Product,
  CreateProductDto,
  UpdateProductDto,
} from '@/types';

interface AxiosError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

export const useProductsStore = defineStore('products', () => {
  const products = ref<Product[]>([]);
  const meta = ref<PaginatedResponse<Product>['meta'] | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchAll(page = 1, limit = 10) {
    loading.value = true;
    error.value = null;
    try {
      const res = await productsApi.list(page, limit);
      products.value = res.data;
      meta.value = res.meta;
    } catch (e) {
      const err = e as AxiosError;
      error.value = err.response?.data?.message ?? 'Failed to load products';
    } finally {
      loading.value = false;
    }
  }

  async function loadMore(page = 1, limit = 10) {
    loading.value = true;
    error.value = null;
    try {
      const res = await productsApi.list(page, limit);
      products.value = [...products.value, ...res.data];
      meta.value = res.meta;
    } catch (e) {
      const err = e as AxiosError;
      error.value =
        err.response?.data?.message ?? 'Failed to load more products';
    } finally {
      loading.value = false;
    }
  }

  async function create(data: CreateProductDto) {
    const product = await productsApi.create(data);
    products.value.unshift(product);
    return product;
  }

  async function update(id: number, data: UpdateProductDto) {
    const updated = await productsApi.update(id, data);
    const idx = products.value.findIndex((p) => p.id === id);
    if (idx !== -1) products.value[idx] = updated;
    return updated;
  }

  async function remove(id: number) {
    await productsApi.remove(id);
    products.value = products.value.filter((p) => p.id !== id);
  }

  return {
    products,
    meta,
    loading,
    error,
    fetchAll,
    loadMore,
    create,
    update,
    remove,
  };
});
