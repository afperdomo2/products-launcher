<template>
  <div id="app">
    <ToastContainer />
    <AppNavbar
      v-if="authStore.isAuthenticated()"
      :user="user"
      @logout="handleLogout"
    />
    <router-view @add-to-cart="handleAddToCart" @buy-now="handleBuyNow" />
    <CartSidebar @checkout="handleCheckout" />
    <ConfirmOrderModal v-model="showConfirmModal" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { useMeQuery } from '@/queries/auth';
import { useRouter } from 'vue-router';
import { useToast } from '@/composables/useToast';
import { useInstallPrompt } from '@/composables/useInstallPrompt';
import AppNavbar from '@/components/common/AppNavbar.vue';
import ToastContainer from '@/components/ui/ToastContainer.vue';
import CartSidebar from '@/components/cart/CartSidebar.vue';
import ConfirmOrderModal from '@/components/cart/ConfirmOrderModal.vue';
import type { Product } from '@/types';

const authStore = useAuthStore();
const cartStore = useCartStore();
const queryClient = useQueryClient();
const { data: user } = useMeQuery();
const router = useRouter();
const toast = useToast();

// Registra los listeners de instalación al arrancar la app, antes de que el
// navbar (que muestra el botón) se monte.
useInstallPrompt();

const showConfirmModal = ref(false);

function handleLogout() {
  authStore.logout();
  queryClient.clear();
  router.push('/login');
}

function handleAddToCart(product: Product) {
  if (!authStore.isAuthenticated()) {
    router.push('/login');
    return;
  }
  const result = cartStore.addItem(product);
  if (result.success) {
    toast.success(result.message);
    cartStore.openCart();
  } else {
    toast.error(result.message);
  }
}

function handleBuyNow(product: Product) {
  if (!authStore.isAuthenticated()) {
    router.push('/login');
    return;
  }
  const result = cartStore.addItem(product);
  if (result.success) {
    showConfirmModal.value = true;
  } else {
    toast.error(result.message);
  }
}

function handleCheckout() {
  cartStore.closeCart();
  showConfirmModal.value = true;
}
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

body {
  font-family:
    'DM Sans',
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    Roboto,
    sans-serif;
  background: #f8fafc;
  color: #1e293b;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  overflow-x: hidden;
}

img,
svg {
  max-width: 100%;
}

button,
input,
select,
textarea {
  font-family: inherit;
}

#app {
  min-height: 100vh;
  min-height: 100dvh;
}
</style>
