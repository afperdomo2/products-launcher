import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import type { Product } from '@/types';

export interface CartItem {
  product: Product;
  quantity: number;
}

const STORAGE_KEY = 'cart_items';

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(loadCart());
  const isOpen = ref(false);

  watch(
    items,
    (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      } catch {
        // almacenamiento no disponible
      }
    },
    { deep: true },
  );

  const totalItems = computed(() =>
    items.value.reduce((sum, item) => sum + item.quantity, 0),
  );

  const totalAmount = computed(() =>
    items.value.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    ),
  );

  function addItem(product: Product, quantity = 1) {
    const existingItem = items.value.find(
      (item) => item.product.id === product.id,
    );
    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      if (newQuantity > product.stock) {
        return {
          success: false,
          message: `Stock insuficiente. Máximo disponible: ${product.stock}`,
        };
      }
      existingItem.quantity = newQuantity;
    } else {
      if (quantity > product.stock) {
        return {
          success: false,
          message: `Stock insuficiente. Máximo disponible: ${product.stock}`,
        };
      }
      items.value.push({ product, quantity });
    }
    return { success: true, message: 'Producto agregado al carrito' };
  }

  function updateQuantity(productId: string, quantity: number) {
    const item = items.value.find((i) => i.product.id === productId);
    if (!item) return { success: false, message: 'Producto no encontrado' };

    if (quantity <= 0) {
      removeItem(productId);
      return { success: true, message: 'Producto eliminado' };
    }

    if (quantity > item.product.stock) {
      return {
        success: false,
        message: `Stock insuficiente. Máximo disponible: ${item.product.stock}`,
      };
    }

    item.quantity = quantity;
    return { success: true, message: 'Cantidad actualizada' };
  }

  function removeItem(productId: string) {
    const idx = items.value.findIndex((item) => item.product.id === productId);
    if (idx !== -1) {
      items.value.splice(idx, 1);
    }
  }

  function clearCart() {
    items.value = [];
  }

  function openCart() {
    isOpen.value = true;
  }

  function closeCart() {
    isOpen.value = false;
  }

  function toggleCart() {
    isOpen.value = !isOpen.value;
  }

  function getOrderItems() {
    return items.value.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
    }));
  }

  return {
    items,
    isOpen,
    totalItems,
    totalAmount,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    openCart,
    closeCart,
    toggleCart,
    getOrderItems,
  };
});
