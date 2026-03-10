<template>
  <article class="product-card">
    <div class="product-card__image-wrapper" @click="$emit('click', product)">
      <img
        :src="`https://picsum.photos/id/${product.id}/400/300`"
        :alt="product.name"
        class="product-card__image"
        loading="lazy"
      />
      <BaseBadge
        v-if="showAvailability"
        :variant="product.available ? 'success' : 'danger'"
        class="product-card__badge"
      >
        {{ product.available ? 'Disponible' : 'No disponible' }}
      </BaseBadge>
    </div>
    <div class="product-card__content" @click="$emit('click', product)">
      <h3 class="product-card__name">{{ product.name }}</h3>
      <p class="product-card__description">{{ product.description }}</p>
      <div class="product-card__info">
        <p class="product-card__price">${{ formatPrice(product.price) }}</p>
        <p
          class="product-card__stock"
          :class="{ 'low-stock': product.stock <= 5 }"
        >
          {{ product.stock }} unidades
        </p>
      </div>
    </div>
    <div class="product-card__actions">
      <BaseButton
        variant="secondary"
        size="small"
        :disabled="!product.available"
        @click="$emit('add-to-cart', product)"
      >
        <svg
          width="16"
          height="16"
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
        Agregar
      </BaseButton>
      <BaseButton
        variant="primary"
        size="small"
        :disabled="!product.available"
        @click="$emit('buy-now', product)"
      >
        Comprar
      </BaseButton>
    </div>
  </article>
</template>

<script setup lang="ts">
import type { Product } from '@/types';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';

defineProps<{
  product: Product;
  showAvailability?: boolean;
}>();

defineEmits<{
  click: [product: Product];
  'add-to-cart': [product: Product];
  'buy-now': [product: Product];
}>();

function formatPrice(price: number): string {
  return price.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}
</script>

<style scoped>
.product-card {
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.05),
    0 1px 2px rgba(0, 0, 0, 0.08);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
  display: flex;
  flex-direction: column;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow:
    0 12px 24px -8px rgba(0, 0, 0, 0.12),
    0 6px 12px -4px rgba(0, 0, 0, 0.08);
}

.product-card__image-wrapper {
  position: relative;
  aspect-ratio: 4/3;
  overflow: hidden;
  cursor: pointer;
}

.product-card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.product-card:hover .product-card__image {
  transform: scale(1.05);
}

.product-card__badge {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
}

.product-card__content {
  padding: 1rem;
  cursor: pointer;
  flex: 1;
}

.product-card__name {
  font-size: 1.1rem;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 0.5rem;
  line-height: 1.3;
}

.product-card__description {
  font-size: 0.875rem;
  color: #64748b;
  margin: 0 0 0.75rem;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-card__info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-card__price {
  font-size: 1.25rem;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0;
}

.product-card__stock {
  font-size: 0.75rem;
  color: #64748b;
  margin: 0;
}

.product-card__stock.low-stock {
  color: #f59e0b;
  font-weight: 500;
}

.product-card__actions {
  padding: 0 1rem 1rem;
  display: flex;
  gap: 0.5rem;
}

.product-card__actions button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
}
</style>
