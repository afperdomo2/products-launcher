import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

const STORAGE_KEY = 'guest_favorites';

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const useFavoritesStore = defineStore('favorites', () => {
  const productIds = ref<string[]>(loadFavorites());

  watch(
    productIds,
    (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      } catch {
        // almacenamiento no disponible
      }
    },
    { deep: true },
  );

  function isFavorite(productId: string): boolean {
    return productIds.value.includes(productId);
  }

  function add(productId: string) {
    if (!productIds.value.includes(productId)) {
      productIds.value.push(productId);
    }
  }

  function remove(productId: string) {
    productIds.value = productIds.value.filter((id) => id !== productId);
  }

  function toggle(productId: string) {
    if (isFavorite(productId)) {
      remove(productId);
    } else {
      add(productId);
    }
  }

  function setIds(ids: string[]) {
    productIds.value = [...ids];
  }

  function clear() {
    productIds.value = [];
  }

  return {
    productIds,
    isFavorite,
    add,
    remove,
    toggle,
    setIds,
    clear,
  };
});
