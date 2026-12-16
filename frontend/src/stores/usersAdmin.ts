import { defineStore } from 'pinia';
import { ref } from 'vue';
import { usersApi } from '@/api/users';
import type {
  PaginatedResponse,
  User,
  CreateUserDto,
  UpdateUserDto,
} from '@/types';

interface AxiosError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

export const useUsersAdminStore = defineStore('usersAdmin', () => {
  const users = ref<User[]>([]);
  const meta = ref<PaginatedResponse<User>['meta'] | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchAll(page = 1, limit = 10) {
    loading.value = true;
    error.value = null;
    try {
      const res = await usersApi.list(page, limit);
      users.value = res.data;
      meta.value = res.meta;
    } catch (e) {
      const err = e as AxiosError;
      error.value = err.response?.data?.message ?? 'Failed to load users';
    } finally {
      loading.value = false;
    }
  }

  async function create(data: CreateUserDto) {
    const user = await usersApi.create(data);
    users.value.unshift(user);
    return user;
  }

  async function update(id: string, data: UpdateUserDto) {
    const updated = await usersApi.update(id, data);
    const idx = users.value.findIndex((u) => u.id === id);
    if (idx !== -1) users.value[idx] = updated;
    return updated;
  }

  async function remove(id: string) {
    await usersApi.remove(id);
    users.value = users.value.filter((u) => u.id !== id);
  }

  return {
    users,
    meta,
    loading,
    error,
    fetchAll,
    create,
    update,
    remove,
  };
});
