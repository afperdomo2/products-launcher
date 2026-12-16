<template>
  <div class="home">
    <section class="home__hero">
      <div class="home__hero-content">
        <h1 class="home__title">Bienvenido a Mi Tienda</h1>
        <p class="home__subtitle">Descubre nuestros productos exclusivos</p>
      </div>
    </section>

    <section class="home__products">
      <div class="home__products-header">
        <h2 class="home__section-title">Productos Disponibles</h2>
        <span class="home__products-count">
          {{ productsStore.meta?.totalRows || 0 }} productos
        </span>
      </div>

      <div
        v-if="productsStore.loading && !productsStore.products.length"
        class="home__loading"
      >
        <div class="home__loading-spinner"></div>
        <p>Cargando productos...</p>
      </div>

      <div v-else-if="!productsStore.products.length" class="home__empty">
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        <p>No hay productos disponibles</p>
      </div>

      <div v-else class="home__grid">
        <ProductCard
          v-for="product in productsStore.products"
          :key="product.id"
          :product="product"
          show-availability
          @add-to-cart="(product) => $emit('add-to-cart', product)"
          @buy-now="(product) => $emit('buy-now', product)"
        />
      </div>

      <div v-if="hasMore" class="home__load-more">
        <BaseButton
          variant="secondary"
          :disabled="productsStore.loading"
          @click="loadMore"
        >
          <template #icon>
            <IconRefresh :class="{ spin: productsStore.loading }" />
          </template>
          {{ productsStore.loading ? 'Cargando...' : 'Ver más productos' }}
        </BaseButton>
      </div>

      <div
        v-if="!hasMore && productsStore.products.length > 0"
        class="home__end"
      >
        <p>Has llegado al final de los productos</p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useProductsStore } from '@/stores/products';
import ProductCard from '@/components/products/ProductCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { IconRefresh } from '@tabler/icons-vue';
import type { Product } from '@/types';

defineEmits<{
  'add-to-cart': [product: Product];
  'buy-now': [product: Product];
}>();

const productsStore = useProductsStore();

const hasMore = computed(() => {
  if (!productsStore.meta) return false;
  return productsStore.meta.page < productsStore.meta.totalPages;
});

const LIMIT = 12;

onMounted(() => {
  if (!productsStore.products.length) {
    productsStore.fetchAll(1, LIMIT);
  }
});

function loadMore() {
  if (!hasMore.value || productsStore.loading) return;
  const nextPage = (productsStore.meta?.page || 1) + 1;
  productsStore.loadMore(nextPage, LIMIT);
}
</script>

<style scoped>
.home {
  min-height: 100vh;
  background: #f8fafc;
}

.home__hero {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  padding: 4rem 2rem;
  text-align: center;
}

.home__hero-content {
  max-width: 600px;
  margin: 0 auto;
}

.home__title {
  font-size: 2.5rem;
  font-weight: 800;
  color: #fff;
  margin: 0 0 0.75rem;
  line-height: 1.2;
}

.home__subtitle {
  font-size: 1.125rem;
  color: #94a3b8;
  margin: 0;
}

.home__products {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.home__products-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.home__section-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}

.home__products-count {
  font-size: 0.9375rem;
  color: #64748b;
}

.home__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.5rem;
}

.home__loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  color: #64748b;
}

.home__loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e2e8f0;
  border-top-color: #1a1a2e;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.home__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  color: #94a3b8;
  text-align: center;
}

.home__empty svg {
  margin-bottom: 1rem;
}

.home__empty p {
  font-size: 1rem;
  margin: 0;
}

.home__load-more {
  display: flex;
  justify-content: center;
  margin-top: 3rem;
}

.home__end {
  text-align: center;
  padding: 2rem;
  color: #94a3b8;
  font-size: 0.9375rem;
}

.home__end p {
  margin: 0;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 640px) {
  .home__hero {
    padding: 2.5rem 1rem;
  }

  .home__title {
    font-size: 1.75rem;
  }

  .home__subtitle {
    font-size: 1rem;
  }

  .home__products {
    padding: 1.25rem 1rem 2rem;
  }

  .home__products-header {
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .home__section-title {
    font-size: 1.25rem;
  }

  .home__grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 1rem;
  }
}

@media (max-width: 420px) {
  .home__grid {
    grid-template-columns: 1fr;
  }

  .home__load-more {
    margin-top: 2rem;
  }
}
</style>
