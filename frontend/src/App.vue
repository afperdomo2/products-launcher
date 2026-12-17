<template>
  <div id="app">
    <ToastContainer />
    <AppNavbar v-if="showNavbar" :user="user" @logout="handleLogout" />
    <router-view @add-to-cart="handleAddToCart" @buy-now="handleBuyNow" />
    <CartSidebar v-if="canPurchase" @checkout="handleCheckout" />
    <ConfirmOrderModal v-if="canPurchase" v-model="showConfirmModal" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { authApi } from '@/api/auth';
import { useMeQuery } from '@/queries/auth';
import { useToast } from '@/composables/useToast';
import { useCanPurchase } from '@/composables/useCanPurchase';
import { useInstallPrompt } from '@/composables/useInstallPrompt';
import AppNavbar from '@/components/common/AppNavbar.vue';
import ToastContainer from '@/components/ui/ToastContainer.vue';
import CartSidebar from '@/components/cart/CartSidebar.vue';
import ConfirmOrderModal from '@/components/cart/ConfirmOrderModal.vue';
import type { Product } from '@/types';

const authStore = useAuthStore();
const cartStore = useCartStore();
const queryClient = useQueryClient();
const route = useRoute();
const router = useRouter();
const toast = useToast();
const { data: user } = useMeQuery();
const canPurchase = useCanPurchase();

// Registra los listeners de instalación al arrancar la app, antes de que el
// navbar (que muestra el botón) se monte.
useInstallPrompt();

const showConfirmModal = ref(false);

watch(canPurchase, (allowed) => {
  if (!allowed) {
    showConfirmModal.value = false;
    cartStore.closeCart();
  }
});

// Las páginas de autenticación se muestran sin navbar para conservar su
// diseño centrado; el resto (incluido el catálogo público) sí lo muestra.
const showNavbar = computed(
  () => !['Login', 'Register', 'Setup'].includes(String(route.name)),
);

async function handleLogout() {
  try {
    await authApi.logout();
  } catch {
    // La sesión local se limpia igualmente
  }
  authStore.logout();
  queryClient.clear();
  router.push('/login');
}

function handleAddToCart(product: Product) {
  if (!canPurchase.value) {
    toast.error('Solo los clientes pueden realizar compras');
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
  if (!canPurchase.value) {
    toast.error('Solo los clientes pueden realizar compras');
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
  if (!canPurchase.value) {
    cartStore.closeCart();
    return;
  }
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
