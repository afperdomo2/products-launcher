import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { authApi } from '@/api/auth';
import { queryClient } from '@/queryClient';
import { authKeys } from '@/queries/auth';

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean;
    bypassAuthRedirect?: boolean;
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
    },
    {
      path: '/products',
      name: 'Products',
      component: () => import('@/views/ProductsView.vue'),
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

  if (!to.meta.public && !authStore.isAuthenticated()) {
    return { name: 'Login' };
  }
  if (
    to.meta.public &&
    !to.meta.bypassAuthRedirect &&
    authStore.isAuthenticated()
  ) {
    return { name: 'Home' };
  }
});

export default router;
