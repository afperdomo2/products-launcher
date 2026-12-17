import api from './axios';
import type {
  PaginatedResponse,
  Product,
  CreateProductDto,
  UpdateProductDto,
} from '@/types';

export const productsApi = {
  list(page = 1, limit = 10): Promise<PaginatedResponse<Product>> {
    return api
      .get('/products', { params: { page, limit } })
      .then((r) => r.data);
  },
  adminList(page = 1, limit = 10): Promise<PaginatedResponse<Product>> {
    return api
      .get('/products/admin', { params: { page, limit } })
      .then((r) => r.data);
  },
  get(id: string): Promise<Product> {
    return api.get(`/products/${id}`).then((r) => r.data);
  },
  create(data: CreateProductDto): Promise<Product> {
    return api.post('/products', data).then((r) => r.data);
  },
  update(id: string, data: UpdateProductDto): Promise<Product> {
    return api.patch(`/products/${id}`, data).then((r) => r.data);
  },
  remove(id: string): Promise<void> {
    return api.delete(`/products/${id}`).then((r) => r.data);
  },
};
