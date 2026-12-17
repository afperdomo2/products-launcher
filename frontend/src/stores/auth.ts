import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useAuthStore = defineStore('auth', () => {
  const authenticated = ref(false);
  const sessionResolved = ref(false);

  function isAuthenticated() {
    return authenticated.value;
  }

  function isSessionResolved() {
    return sessionResolved.value;
  }

  function setAuthenticated(value: boolean) {
    authenticated.value = value;
    sessionResolved.value = true;
  }

  function setSessionResolved(value: boolean) {
    sessionResolved.value = value;
  }

  function logout() {
    authenticated.value = false;
    sessionResolved.value = true;
  }

  return {
    authenticated,
    sessionResolved,
    isAuthenticated,
    isSessionResolved,
    setAuthenticated,
    setSessionResolved,
    logout,
  };
});
