<template>
  <div class="page">
    <PageHeader
      title="Mis favoritos"
      subtitle="Productos que guardaste para comprar después"
    >
      <template #actions>
        <BaseButton
          variant="secondary"
          :disabled="isFetching"
          @click="refetch()"
        >
          <template #icon>
            <IconRefresh :class="{ spin: isFetching }" />
          </template>
        </BaseButton>
      </template>
    </PageHeader>

    <div v-if="isError" class="error-banner">
      {{ errorMessage }}
    </div>

    <div v-if="isPending && !favorites.length" class="loading">
      Cargando favoritos...
    </div>

    <div v-else-if="!favorites.length" class="empty">
      <svg
        width="64"
        height="64"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      >
        <path
          d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
        />
      </svg>
      <p class="empty__title">Aún no tienes productos favoritos</p>
      <p class="empty__text">
        Marca productos con el corazón desde el catálogo para guardarlos aquí.
      </p>
      <BaseButton variant="primary" @click="router.push('/')">
        Explorar catálogo
      </BaseButton>
    </div>

    <template v-else>
      <div class="favorites-grid">
        <ProductCard
          v-for="favorite in favorites"
          :key="favorite.id"
          :product="favorite.product"
          :favorite="true"
          :show-actions="canPurchase"
          :show-favorite="canPurchase"
          show-availability
          @add-to-cart="(product) => $emit('add-to-cart', product)"
          @buy-now="(product) => $emit('buy-now', product)"
          @toggle-favorite="handleRemove"
        />
      </div>

      <BasePagination
        v-if="meta"
        :current-page="meta.page"
        :last-page="meta.totalPages"
        @prev="handlePrevPage"
        @next="handleNextPage"
        @page="handleChangePage"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  useFavoritesQuery,
  useRemoveFavoriteMutation,
} from '@/queries/favorites';
import { getApiErrorMessage } from '@/api/errors';
import { useCanPurchase } from '@/composables/useCanPurchase';
import { useToast } from '@/composables/useToast';
import type { Product } from '@/types';
import BaseButton from '@/components/ui/BaseButton.vue';
import BasePagination from '@/components/ui/BasePagination.vue';
import PageHeader from '@/components/common/PageHeader.vue';
import ProductCard from '@/components/products/ProductCard.vue';
import { IconRefresh } from '@tabler/icons-vue';

defineEmits<{
  'add-to-cart': [product: Product];
  'buy-now': [product: Product];
}>();

const LIMIT = 12;
const router = useRouter();
const toast = useToast();
const page = ref(1);
const canPurchase = useCanPurchase();

const { data, isPending, isError, error, isFetching, refetch } =
  useFavoritesQuery(page, LIMIT, canPurchase);
const favorites = computed(() => data.value?.data ?? []);
const meta = computed(() => data.value?.meta ?? null);
const errorMessage = computed(() =>
  isError.value
    ? getApiErrorMessage(error.value, 'No se pudieron cargar los favoritos')
    : null,
);

const { mutate: removeFavorite } = useRemoveFavoriteMutation();

function handleRemove(product: Product) {
  removeFavorite(product.id, {
    onSuccess: () => {
      toast.success('Producto eliminado de favoritos');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'No se pudo eliminar el favorito'));
    },
  });
}

function handleChangePage(newPage: number) {
  page.value = newPage;
}

function handlePrevPage() {
  if (page.value > 1) {
    page.value -= 1;
  }
}

function handleNextPage() {
  if (meta.value && page.value < meta.value.totalPages) {
    page.value += 1;
  }
}

watch(meta, (newMeta) => {
  if (newMeta && newMeta.totalPages > 0 && page.value > newMeta.totalPages) {
    page.value = newMeta.totalPages;
  }
});
</script>

<style scoped>
.page {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.error-banner {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  margin-bottom: 1rem;
  font-size: 0.875rem;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #64748b;
  background: #fff;
  border-radius: 10px;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 4rem 2rem;
  background: #fff;
  border-radius: 12px;
  color: #94a3b8;
  text-align: center;
}

.empty__title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #334155;
  margin: 0;
}

.empty__text {
  font-size: 0.9375rem;
  color: #64748b;
  margin: 0 0 0.5rem;
  max-width: 420px;
}

.favorites-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.5rem;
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
  .page {
    padding: 1rem;
  }

  .favorites-grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 1rem;
  }
}

@media (max-width: 420px) {
  .favorites-grid {
    grid-template-columns: 1fr;
  }
}
</style>
