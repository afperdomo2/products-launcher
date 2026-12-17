import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { authApi } from '@/api/auth';
import { queryClient } from '@/queryClient';
import { authKeys } from '@/queries/auth';
import type { Role } from '@/types';

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean;
    bypassAuthRedirect?: boolean;
    roles?: Role[];
  }
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/setup',
      name: 'Setup',
      component: () => import('@/views/SetupView.vue'),
      meta: { public: true },
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/register',
      name: 'Register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { public: true },
    },
    {
      path: '/',
      name: 'Home',
      component: () => import('@/views/HomeView.vue'),
      meta: { public: true },
    },
    {
      path: '/products',
      name: 'Products',
      component: () => import('@/views/ProductsView.vue'),
      meta: { roles: ['ADMIN'] },
    },
    {
      path: '/favorites',
      name: 'Favorites',
      component: () => import('@/views/FavoritesView.vue'),
      meta: { roles: ['CUSTOMER'] },
    },
    {
      path: '/orders',
      name: 'Orders',
      component: () => import('@/views/OrdersView.vue'),
    },
    {
      path: '/users',
      name: 'Users',
      component: () => import('@/views/UsersView.vue'),
      meta: { roles: ['ADMIN'] },
    },
    {
      path: '/profile',
      name: 'Profile',
      component: () => import('@/views/ProfileView.vue'),
    },
    {
      path: '/payment/success',
      name: 'PaymentSuccess',
      component: () => import('@/views/PaymentSuccessView.vue'),
      meta: { public: true, bypassAuthRedirect: true },
    },
    {
      path: '/payment/cancel',
      name: 'PaymentCancel',
      component: () => import('@/views/PaymentCancelView.vue'),
      meta: { public: true, bypassAuthRedirect: true },
    },
  ],
});

async function ensureSession(authStore: ReturnType<typeof useAuthStore>) {
  if (authStore.isAuthenticated()) return true;
  if (authStore.isSessionResolved()) return false;

  try {
    await queryClient.fetchQuery({
      queryKey: authKeys.me,
      queryFn: () => authApi.session(),
      staleTime: 60_000,
      retry: false,
    });
    authStore.setAuthenticated(true);
    return true;
  } catch (error: any) {
    if (error?.response?.status === 401) {
      authStore.logout();
    }
    return false;
  }
}

router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  let hasSystemUser = false;
  try {
    hasSystemUser = await queryClient.fetchQuery({
      queryKey: authKeys.systemUser,
      queryFn: () => authApi.hasSystemUser(),
      staleTime: Infinity,
      retry: false,
    });
  } catch {
    hasSystemUser = false;
  }

  if (!hasSystemUser && to.name !== 'Setup') {
    return { name: 'Setup' };
  }

  if (to.meta.public && to.name === 'Setup' && hasSystemUser) {
    return { name: 'Login' };
  }

  const authenticated = await ensureSession(authStore);

  if (!to.meta.public && !authenticated) {
    return { name: 'Login', query: { redirect: to.fullPath } };
  }

  if (!to.meta.public && to.meta.roles?.length) {
    try {
      const me = await queryClient.fetchQuery({
        queryKey: authKeys.me,
        queryFn: () => authApi.me(),
        staleTime: 60_000,
        retry: false,
      });
      if (!me || !to.meta.roles.includes(me.role)) {
        return { name: 'Home' };
      }
    } catch {
      return { name: 'Login', query: { redirect: to.fullPath } };
    }
  }

  if (
    to.meta.public &&
    !to.meta.bypassAuthRedirect &&
    authenticated &&
    to.name !== 'Home'
  ) {
    return { name: 'Home' };
  }
});

export default router;
