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
  if (!authStore.isAuthenticated()) return;

  try {
    const res = await authApi.verify();
    authStore.setToken(res.token);

    try {
      await queryClient.fetchQuery({
        queryKey: authKeys.me,
        queryFn: () => authApi.me(),
        staleTime: 60_000,
      });
    } catch {
      // keep token payload user if profile fetch fails
      queryClient.setQueryData(authKeys.me, res.user);
    }
  } catch {
    authStore.logout();
    queryClient.removeQueries({ queryKey: authKeys.me });
  }
}

restoreSession().finally(() => {
  app.mount('#app');
});
