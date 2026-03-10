<template>
  <header class="app-navbar">
    <div class="app-navbar__brand">
      <router-link to="/" class="app-navbar__logo">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9,22 9,12 15,12 15,22" />
        </svg>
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
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useCartStore } from '@/stores/cart';
import type { User } from '@/types';

defineProps<{
  user?: User | null;
}>();

defineEmits<{
  logout: [];
}>();

const route = useRoute();
const cartStore = useCartStore();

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

.app-navbar__logo svg {
  color: #60a5fa;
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
</style>
