import api from './axios';
import type { Favorite, PaginatedResponse } from '@/types';

export const favoritesApi = {
  list(page = 1, limit = 10): Promise<PaginatedResponse<Favorite>> {
    return api
      .get('/favorites', { params: { page, limit } })
      .then((r) => r.data);
  },
  ids(): Promise<string[]> {
    return api.get('/favorites/ids').then((r) => r.data);
  },
  add(productId: string): Promise<Favorite> {
    return api.post('/favorites', { productId }).then((r) => r.data);
  },
  remove(productId: string): Promise<{ removed: boolean }> {
    return api.delete(`/favorites/${productId}`).then((r) => r.data);
  },
  merge(productIds: string[]): Promise<string[]> {
    return api.post('/favorites/merge', { productIds }).then((r) => r.data);
  },
};
