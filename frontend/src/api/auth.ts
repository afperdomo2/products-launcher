import api from './axios';
import type { AuthResponse, User } from '@/types';

export const authApi = {
  register(
    name: string,
    email: string,
    password: string,
  ): Promise<AuthResponse> {
    return api
      .post('/auth/register', { name, email, password })
      .then((r) => r.data);
  },
  login(email: string, password: string): Promise<AuthResponse> {
    return api.post('/auth/login', { email, password }).then((r) => r.data);
  },
  verify(): Promise<AuthResponse> {
    return api.get('/auth/verify').then((r) => r.data);
  },
  me(): Promise<User> {
    return api.get('/auth/me').then((r) => r.data);
  },
  hasSystemUser(): Promise<boolean> {
    return api.get('/auth/has-system-user').then((r) => r.data);
  },
  setup(name: string, email: string, password: string): Promise<AuthResponse> {
    return api
      .post('/auth/setup', { name, email, password })
      .then((r) => r.data);
  },
};
