import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import App from './App.vue';
import router from './router';
import { queryClient } from './queryClient';
import { authApi } from './api/auth';
import { authKeys } from './queries/auth';
import { useAuthStore } from './stores/auth';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(VueQueryPlugin, { queryClient });
app.use(router);

async function restoreSession() {
  const authStore = useAuthStore();
  // Limpia el token de la versión anterior basada en localStorage
  localStorage.removeItem('token');

  try {
    const user = await authApi.session();
    authStore.setAuthenticated(true);
    queryClient.setQueryData(authKeys.me, user);
  } catch (error: any) {
    if (error?.response?.status === 401) {
      authStore.logout();
      queryClient.removeQueries({ queryKey: authKeys.me });
    } else {
      // Si el backend no está disponible, no se descarta la cookie:
      // el router reintentará resolver la sesión más adelante.
      authStore.setSessionResolved(false);
    }
  }
}

restoreSession().finally(() => {
  app.mount('#app');
});
