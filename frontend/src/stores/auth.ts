import { defineStore } from 'pinia';
import { ref } from 'vue';
import { authApi } from '@/api/auth';
import type { User } from '@/types';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const token = ref<string | null>(localStorage.getItem('token'));
  const loading = ref(false);
  const error = ref<string | null>(null);

  const isAuthenticated = () => !!token.value;

  async function login(email: string, password: string) {
    loading.value = true;
    error.value = null;
    try {
      const res = await authApi.login(email, password);
      token.value = res.token;
      user.value = res.user;
      localStorage.setItem('token', res.token);
    } catch (e: any) {
      error.value = e.response?.data?.message ?? 'Login failed';
      throw e;
    } finally {
      loading.value = false;
    }
  }

  async function register(name: string, email: string, password: string) {
    loading.value = true;
    error.value = null;
    try {
      const res = await authApi.register(name, email, password);
      token.value = res.token;
      user.value = res.user;
      localStorage.setItem('token', res.token);
    } catch (e: any) {
      error.value = e.response?.data?.message ?? 'Error al registrarse';
      throw e;
    } finally {
      loading.value = false;
    }
  }

  async function verify() {
    if (!token.value) return;
    try {
      const res = await authApi.verify();
      user.value = res.user;
      token.value = res.token;
      localStorage.setItem('token', res.token);
      try {
        user.value = await authApi.me();
      } catch {
        // keep token payload user if profile fetch fails
      }
    } catch {
      logout();
    }
  }

  async function fetchMe() {
    if (!token.value) return;
    try {
      user.value = await authApi.me();
    } catch (e: any) {
      error.value = e.response?.data?.message ?? 'Error al cargar el perfil';
      throw e;
    }
  }

  function logout() {
    token.value = null;
    user.value = null;
    localStorage.removeItem('token');
  }

  return {
    user,
    token,
    loading,
    error,
    isAuthenticated,
    login,
    register,
    verify,
    fetchMe,
    logout,
  };
});
