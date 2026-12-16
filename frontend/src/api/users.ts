import api from './axios';
import type {
  PaginatedResponse,
  User,
  CreateUserDto,
  UpdateUserDto,
} from '@/types';

export const usersApi = {
  list(page = 1, limit = 10): Promise<PaginatedResponse<User>> {
    return api
      .get('/users', { params: { page, limit } })
      .then((r) => r.data);
  },
  get(id: string): Promise<User> {
    return api.get(`/users/${id}`).then((r) => r.data);
  },
  create(data: CreateUserDto): Promise<User> {
    return api.post('/users', data).then((r) => r.data);
  },
  update(id: string, data: UpdateUserDto): Promise<User> {
    return api.patch(`/users/${id}`, data).then((r) => r.data);
  },
  remove(id: string): Promise<User> {
    return api.delete(`/users/${id}`).then((r) => r.data);
  },
};
