import api from './axios';
import type {
  AuthResponse,
  ChangePasswordDto,
  UpdateProfileDto,
  User,
} from '@/types';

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
  session(): Promise<User> {
    return api
      .get('/auth/me', { skipAuthRedirect: true } as any)
      .then((r) => r.data);
  },
  me(): Promise<User> {
    return api.get('/auth/me').then((r) => r.data);
  },
  logout(): Promise<void> {
    return api.post('/auth/logout').then(() => undefined);
  },
  updateProfile(data: UpdateProfileDto): Promise<User> {
    return api.patch('/auth/me', data).then((r) => r.data);
  },
  changePassword(data: ChangePasswordDto): Promise<{ message: string }> {
    return api.patch('/auth/change-password', data).then((r) => r.data);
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
