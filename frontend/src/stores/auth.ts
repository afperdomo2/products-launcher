import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'));

  function isAuthenticated() {
    return !!token.value;
  }

  function setToken(value: string) {
    token.value = value;
    localStorage.setItem('token', value);
  }

  function logout() {
    token.value = null;
    localStorage.removeItem('token');
  }

  return { token, isAuthenticated, setToken, logout };
});
