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

    <nav class="app-navbar__nav" :class="{ 'app-navbar__nav--open': menuOpen }">
      <router-link
        to="/"
        class="app-navbar__link"
        :class="{ 'app-navbar__link--active': isActive('/') }"
      >
        Inicio
      </router-link>
      <router-link
        v-if="isAdmin"
        to="/products"
        class="app-navbar__link"
        :class="{ 'app-navbar__link--active': isActive('/products') }"
      >
        Productos
      </router-link>
      <router-link
        v-if="isCustomer"
        to="/favorites"
        class="app-navbar__link"
        :class="{ 'app-navbar__link--active': isActive('/favorites') }"
      >
        Favoritos
      </router-link>
      <router-link
        v-if="isAuthenticated"
        to="/orders"
        class="app-navbar__link"
        :class="{ 'app-navbar__link--active': isActive('/orders') }"
      >
        Pedidos
      </router-link>
      <router-link
        v-if="isAdmin"
        to="/users"
        class="app-navbar__link"
        :class="{ 'app-navbar__link--active': isActive('/users') }"
      >
        Usuarios
      </router-link>

      <div v-if="isAuthenticated" class="app-navbar__mobile-account">
        <div class="mobile-account__identity">
          <UserAvatar
            :name="user?.name"
            :email="user?.email"
            :avatar-url="user?.avatarUrl"
            size="lg"
          />
          <div class="mobile-account__text">
            <span class="mobile-account__name">{{ user?.name }}</span>
            <span class="mobile-account__email">{{ user?.email }}</span>
          </div>
        </div>
        <div class="mobile-account__actions">
          <router-link
            to="/profile"
            class="mobile-account__item"
            :class="{
              'mobile-account__item--active': isActive('/profile'),
            }"
            @click="menuOpen = false"
          >
            <IconUser size="18" />
            Mi perfil
          </router-link>
          <button
            type="button"
            class="mobile-account__item mobile-account__item--danger"
            @click="handleLogout"
          >
            <IconLogout size="18" />
            Cerrar sesión
          </button>
        </div>
      </div>

      <div v-else class="app-navbar__mobile-guest">
        <router-link
          :to="{ name: 'Login' }"
          class="mobile-account__item"
          @click="menuOpen = false"
        >
          <IconLogin size="18" />
          Iniciar sesión
        </router-link>
        <router-link
          :to="{ name: 'Register' }"
          class="mobile-account__item mobile-account__item--primary"
          @click="menuOpen = false"
        >
          <IconUserPlus size="18" />
          Crear cuenta
        </router-link>
      </div>
    </nav>

    <div class="app-navbar__user">
      <button
        v-if="showCart"
        class="cart-button"
        :aria-label="
          cartStore.totalItems > 0
            ? `Abrir carrito (${cartStore.totalItems})`
            : 'Abrir carrito'
        "
        @click="cartStore.toggleCart"
      >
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

      <span
        v-if="showCart"
        class="app-navbar__divider"
        aria-hidden="true"
      ></span>

      <div v-if="isAuthenticated" ref="accountRef" class="app-navbar__account">
        <button
          ref="accountTriggerRef"
          type="button"
          class="account-trigger"
          :class="{
            'account-trigger--active': isActive('/profile') || accountMenuOpen,
          }"
          aria-haspopup="menu"
          :aria-expanded="accountMenuOpen"
          aria-controls="account-menu"
          @click="toggleAccountMenu"
        >
          <UserAvatar
            :name="user?.name"
            :email="user?.email"
            :avatar-url="user?.avatarUrl"
            size="md"
          />
          <span class="account-trigger__name">{{ user?.name }}</span>
          <IconChevronDown
            class="account-trigger__chevron"
            :class="{
              'account-trigger__chevron--open': accountMenuOpen,
            }"
            size="16"
          />
        </button>

        <div
          v-if="accountMenuOpen"
          id="account-menu"
          class="account-menu"
          role="menu"
        >
          <div class="account-menu__header">
            <UserAvatar
              :name="user?.name"
              :email="user?.email"
              :avatar-url="user?.avatarUrl"
              size="lg"
            />
            <div class="account-menu__identity">
              <span class="account-menu__name">{{ user?.name }}</span>
              <span class="account-menu__email">{{ user?.email }}</span>
            </div>
          </div>
          <div class="account-menu__divider" aria-hidden="true"></div>
          <router-link
            to="/profile"
            class="account-menu__item"
            role="menuitem"
            @click="accountMenuOpen = false"
          >
            <IconUser size="18" />
            Mi perfil
          </router-link>
          <div class="account-menu__divider" aria-hidden="true"></div>
          <button
            type="button"
            class="account-menu__item account-menu__item--danger"
            role="menuitem"
            @click="handleLogout"
          >
            <IconLogout size="18" />
            Cerrar sesión
          </button>
        </div>
      </div>

      <div v-else class="app-navbar__guest">
        <router-link :to="{ name: 'Login' }" class="app-navbar__guest-login">
          Iniciar sesión
        </router-link>
        <router-link
          :to="{ name: 'Register' }"
          class="app-navbar__guest-register"
        >
          Crear cuenta
        </router-link>
      </div>

      <button
        class="app-navbar__toggle"
        :aria-expanded="menuOpen"
        aria-label="Abrir menú"
        @click="toggleMobileMenu"
      >
        <svg
          v-if="!menuOpen"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
        <svg
          v-else
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  IconChevronDown,
  IconLogin,
  IconLogout,
  IconUser,
  IconUserPlus,
} from '@tabler/icons-vue';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import type { User } from '@/types';
import UserAvatar from '@/components/common/UserAvatar.vue';

const props = defineProps<{
  user?: User | null;
}>();

const emit = defineEmits<{
  logout: [];
}>();

const route = useRoute();
const authStore = useAuthStore();
const cartStore = useCartStore();
const isAuthenticated = computed(() => authStore.isAuthenticated());
const isAdmin = computed(() => props.user?.role === 'ADMIN');
const isCustomer = computed(() => props.user?.role === 'CUSTOMER');
const showCart = computed(
  () => !isAuthenticated.value || props.user?.role === 'CUSTOMER',
);
const menuOpen = ref(false);
const accountMenuOpen = ref(false);
const accountRef = ref<HTMLElement | null>(null);
const accountTriggerRef = ref<HTMLButtonElement | null>(null);

watch(
  () => route.path,
  () => {
    menuOpen.value = false;
    accountMenuOpen.value = false;
  },
);

function handleDocumentClick(event: MouseEvent) {
  if (!accountMenuOpen.value) return;
  const target = event.target as Node | null;
  if (accountRef.value && target && !accountRef.value.contains(target)) {
    accountMenuOpen.value = false;
  }
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return;
  if (accountMenuOpen.value) {
    accountMenuOpen.value = false;
    accountTriggerRef.value?.focus();
  }
  if (menuOpen.value) {
    menuOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('keydown', handleDocumentKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
  document.removeEventListener('keydown', handleDocumentKeydown);
});

function toggleAccountMenu() {
  accountMenuOpen.value = !accountMenuOpen.value;
  if (accountMenuOpen.value) {
    menuOpen.value = false;
  }
}

function toggleMobileMenu() {
  menuOpen.value = !menuOpen.value;
  if (menuOpen.value) {
    accountMenuOpen.value = false;
  }
}

function handleLogout() {
  menuOpen.value = false;
  accountMenuOpen.value = false;
  emit('logout');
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
  position: relative;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0 2rem;
  height: 64px;
  background: #1a1a2e;
  color: #e2e8f0;
}

.app-navbar__brand {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.app-navbar__logo {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  text-decoration: none;
  color: #fff;
  font-weight: 700;
  font-size: 1.125rem;
  white-space: nowrap;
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
  gap: 0.75rem;
  flex-shrink: 0;
}

.app-navbar__divider {
  width: 1px;
  height: 24px;
  background: rgba(255, 255, 255, 0.12);
}

.app-navbar__toggle {
  display: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 8px;
  color: #e2e8f0;
  cursor: pointer;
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

.app-navbar__account {
  position: relative;
}

.account-trigger {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  height: 40px;
  padding: 0.25rem 0.5rem 0.25rem 0.25rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 9999px;
  color: #e2e8f0;
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;
}

.account-trigger:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.16);
}

.account-trigger--active {
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.2);
}

.account-trigger__name {
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-trigger__chevron {
  color: #94a3b8;
  transition: transform 0.2s ease;
}

.account-trigger__chevron--open {
  transform: rotate(180deg);
}

.account-menu {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 200;
  min-width: 240px;
  padding: 0.5rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow:
    0 16px 32px -12px rgba(15, 23, 42, 0.25),
    0 4px 12px rgba(15, 23, 42, 0.08);
  color: #1e293b;
}

.account-menu__header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0.5rem 0.75rem;
}

.account-menu__identity {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 0.125rem;
}

.account-menu__name {
  font-size: 0.875rem;
  font-weight: 600;
  color: #0f172a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-menu__email {
  font-size: 0.75rem;
  color: #64748b;
  overflow-wrap: anywhere;
}

.account-menu__divider {
  height: 1px;
  margin: 0.25rem 0;
  background: #f1f5f9;
}

.account-menu__item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  padding: 0.625rem 0.75rem;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: #334155;
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}

.account-menu__item:hover {
  background: #f1f5f9;
  color: #1a1a2e;
}

.account-menu__item--danger {
  color: #dc2626;
}

.account-menu__item--danger:hover {
  background: #fef2f2;
  color: #b91c1c;
}

.app-navbar__mobile-guest {
  display: none;
}

.app-navbar__guest {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.app-navbar__guest-login {
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  color: #e2e8f0;
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  transition: background 0.15s ease;
}

.app-navbar__guest-login:hover {
  background: rgba(255, 255, 255, 0.1);
}

.app-navbar__guest-register {
  padding: 0.5rem 0.875rem;
  border-radius: 8px;
  background: #fff;
  color: #1a1a2e;
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.15s ease;
}

.app-navbar__guest-register:hover {
  background: #e2e8f0;
}

.app-navbar__mobile-account {
  display: none;
}

@media (max-width: 1024px) {
  .app-navbar {
    padding: 0 1rem;
  }

  .app-navbar__nav {
    gap: 0.25rem;
  }

  .app-navbar__link {
    padding: 0.5rem 0.625rem;
  }

  .account-trigger__name {
    display: none;
  }
}

@media (max-width: 768px) {
  .app-navbar {
    padding: 0 1rem;
    height: 60px;
  }

  .app-navbar__logo {
    font-size: 1rem;
  }

  .app-navbar__user {
    gap: 0.5rem;
  }

  .app-navbar__toggle {
    display: flex;
  }

  .app-navbar__divider,
  .app-navbar__account,
  .app-navbar__guest {
    display: none;
  }

  .app-navbar__nav {
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    flex-direction: column;
    align-items: stretch;
    gap: 0.25rem;
    padding: 0.75rem 1rem 1rem;
    background: #1a1a2e;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 16px 24px -12px rgba(0, 0, 0, 0.4);
  }

  .app-navbar__nav--open {
    display: flex;
  }

  .app-navbar__link {
    padding: 0.75rem 1rem;
    font-size: 1rem;
  }

  .app-navbar__mobile-account,
  .app-navbar__mobile-guest {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-top: 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }

  .app-navbar__mobile-guest {
    gap: 0.25rem;
  }

  .mobile-account__item--primary {
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }

  .mobile-account__identity {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.25rem 0.5rem;
    min-width: 0;
  }

  .mobile-account__text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 0.125rem;
  }

  .mobile-account__name {
    font-size: 0.9375rem;
    font-weight: 600;
    color: #f1f5f9;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .mobile-account__email {
    font-size: 0.8125rem;
    color: #94a3b8;
    overflow-wrap: anywhere;
  }

  .mobile-account__actions {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .mobile-account__item {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    min-height: 44px;
    padding: 0.625rem 1rem;
    background: transparent;
    border: none;
    border-radius: 8px;
    color: #e2e8f0;
    font-family: inherit;
    font-size: 1rem;
    font-weight: 500;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }

  .mobile-account__item:hover,
  .mobile-account__item--active {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }

  .mobile-account__item--danger {
    color: #fca5a5;
  }

  .mobile-account__item--danger:hover {
    background: rgba(239, 68, 68, 0.15);
    color: #fecaca;
  }
}
</style>
