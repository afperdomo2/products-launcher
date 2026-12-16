<template>
  <header class="app-navbar">
    <div class="app-navbar__brand">
      <router-link to="/" class="app-navbar__logo">
        <img
          src="/favicon.svg"
          alt=""
          width="28"
          height="28"
          class="app-navbar__logo-icon"
        />
        <span>Mi Tienda</span>
      </router-link>
    </div>
    <nav class="app-navbar__nav">
      <router-link
        to="/"
        class="app-navbar__link"
        :class="{ 'app-navbar__link--active': isActive('/') }"
      >
        Inicio
      </router-link>
      <router-link
        to="/products"
        class="app-navbar__link"
        :class="{ 'app-navbar__link--active': isActive('/products') }"
      >
        Productos
      </router-link>
      <router-link
        to="/orders"
        class="app-navbar__link"
        :class="{ 'app-navbar__link--active': isActive('/orders') }"
      >
        Pedidos
      </router-link>
    </nav>
    <div class="app-navbar__user">
      <button
        v-if="canInstall"
        type="button"
        class="install-button"
        aria-label="Instalar aplicación"
        @click="handleInstallClick"
      >
        <IconDownload :size="18" :stroke-width="1.75" />
        <span class="install-button__label">Instalar app</span>
      </button>
      <button class="cart-button" @click="cartStore.toggleCart">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path
            d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"
          />
        </svg>
        <span v-if="cartStore.totalItems > 0" class="cart-badge">
          {{ cartStore.totalItems }}
        </span>
      </button>
      <span class="app-navbar__username">{{ user?.name }}</span>
      <button class="app-navbar__logout" @click="$emit('logout')">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16,17 21,12 16,7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        Salir
      </button>
    </div>
  </header>

  <!-- iOS no emite beforeinstallprompt: mostramos los pasos manuales -->
  <BaseModal v-model="showIosInstallHelp" title="Instalar Mi Tienda" size="sm">
    <p class="install-help__text">
      Para instalar la aplicación en tu iPhone o iPad:
    </p>
    <ol class="install-help__steps">
      <li>Toca el botón <strong>Compartir</strong> en la barra de Safari.</li>
      <li>Elige <strong>Añadir a pantalla de inicio</strong>.</li>
      <li>Toca <strong>Añadir</strong> para confirmar.</li>
    </ol>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { IconDownload } from '@tabler/icons-vue';
import { useCartStore } from '@/stores/cart';
import { useInstallPrompt } from '@/composables/useInstallPrompt';
import BaseModal from '@/components/ui/BaseModal.vue';
import type { User } from '@/types';

defineProps<{
  user?: User | null;
}>();

defineEmits<{
  logout: [];
}>();

const route = useRoute();
const cartStore = useCartStore();
const { canInstall, isIos, promptInstall } = useInstallPrompt();

const showIosInstallHelp = ref(false);

async function handleInstallClick() {
  if (isIos.value) {
    showIosInstallHelp.value = true;
    return;
  }
  await promptInstall();
}

function isActive(path: string): boolean {
  if (path === '/') {
    return route.path === '/';
  }
  return route.path.startsWith(path);
}
</script>

<style scoped>
.app-navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  height: 64px;
  background: #1a1a2e;
  color: #e2e8f0;
}

.app-navbar__brand {
  display: flex;
  align-items: center;
}

.app-navbar__logo {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  text-decoration: none;
  color: #fff;
  font-weight: 700;
  font-size: 1.125rem;
}

.app-navbar__logo-icon {
  display: block;
  width: 28px;
  height: 28px;
  border-radius: 6px;
}

.app-navbar__nav {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.app-navbar__link {
  padding: 0.5rem 1rem;
  border-radius: 6px;
  text-decoration: none;
  color: #94a3b8;
  font-size: 0.9375rem;
  font-weight: 500;
  transition: all 0.15s ease;
}

.app-navbar__link:hover {
  color: #e2e8f0;
  background: rgba(255, 255, 255, 0.05);
}

.app-navbar__link--active {
  color: #fff;
  background: rgba(255, 255, 255, 0.1);
}

.app-navbar__user {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.install-button {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.75rem;
  background: rgba(52, 211, 153, 0.15);
  border: none;
  border-radius: 6px;
  color: #6ee7b7;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.install-button:hover {
  background: rgba(52, 211, 153, 0.25);
  color: #a7f3d0;
}

.cart-button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 8px;
  color: #e2e8f0;
  cursor: pointer;
  transition: all 0.15s ease;
}

.cart-button:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
}

.cart-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  background: #ef4444;
  border-radius: 9px;
  font-size: 0.7rem;
  font-weight: 600;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.app-navbar__username {
  font-size: 0.875rem;
  color: #94a3b8;
}

.app-navbar__logout {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.875rem;
  background: rgba(239, 68, 68, 0.15);
  border: none;
  border-radius: 6px;
  color: #fca5a5;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.app-navbar__logout:hover {
  background: rgba(239, 68, 68, 0.25);
  color: #fecaca;
}

.install-help__text {
  margin: 0;
  color: #475569;
  font-size: 0.9375rem;
}

.install-help__steps {
  margin: 0.75rem 0 0;
  padding-left: 1.25rem;
  color: #475569;
  font-size: 0.9375rem;
  line-height: 1.7;
}

.install-help__steps li + li {
  margin-top: 0.375rem;
}

@media (max-width: 720px) {
  .install-button__label {
    display: none;
  }

  .install-button {
    padding: 0.5rem;
  }
}
</style>
