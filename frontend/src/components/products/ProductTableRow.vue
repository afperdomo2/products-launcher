<template>
  <tr class="product-table-row">
    <td
      class="product-table-row__id"
      data-label="ID"
      :title="product.id"
    >
      {{ shortId }}
    </td>
    <td class="product-table-row__product" data-label="Producto">
      <div class="product-cell">
        <div class="product-cell__image">
          <img
            :src="`https://picsum.photos/80/80?random=${product.id}`"
            :alt="product.name"
            class="product-cell__img"
          />
        </div>
        <div class="product-cell__info">
          <div class="product-cell__name">{{ product.name }}</div>
          <div class="product-cell__description">{{ product.description }}</div>
        </div>
      </div>
    </td>
    <td
      class="product-table-row__price base-table__cell--align-right"
      data-label="Precio"
    >
      ${{ product.price.toFixed(2) }}
    </td>
    <td
      class="product-table-row__stock base-table__cell--align-center"
      data-label="Stock"
    >
      {{ product.stock }}
    </td>
    <td
      class="product-table-row__toggle base-table__cell--align-center"
      data-label="Disponible"
    >
      <BaseToggle
        :model-value="product.available"
        @change="(value) => $emit('toggle-available', product, value)"
      />
    </td>
    <td
      class="product-table-row__actions base-table__cell--align-center"
      data-label="Acciones"
    >
      <BaseButton variant="secondary" size="sm" @click="$emit('edit', product)">
        <template #icon>
          <IconPencil />
        </template>
        Editar
      </BaseButton>
      <BaseButton variant="danger" size="sm" @click="$emit('delete', product)">
        <template #icon>
          <IconTrash />
        </template>
        Eliminar
      </BaseButton>
    </td>
  </tr>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Product } from '@/types';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseToggle from '@/components/ui/BaseToggle.vue';
import { IconPencil, IconTrash } from '@tabler/icons-vue';

const props = defineProps<{
  product: Product;
}>();

const shortId = computed(() => props.product.id.slice(0, 8));

defineEmits<{
  edit: [product: Product];
  'toggle-available': [product: Product, available: boolean];
  delete: [product: Product];
}>();
</script>

<style scoped>
.product-table-row {
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

.product-table-row:hover {
  background: linear-gradient(90deg, #f8fafc 0%, #f1f5f9 100%);
  box-shadow: inset 0 1px 3px rgba(15, 23, 42, 0.05);
}

.product-table-row td {
  padding: 1rem;
  font-size: 0.875rem;
  color: #334155;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.product-table-row__id {
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 0.8125rem;
  color: #64748b;
  width: 110px;
  max-width: 110px;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Producto (nombre + imagen) */
.product-cell {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.product-cell__image {
  flex-shrink: 0;
  width: 80px;
  height: 80px;
  border-radius: 10px;
  overflow: hidden;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  border: 1px solid #e2e8f0;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
}

.product-cell__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.product-table-row:hover .product-cell__img {
  transform: scale(1.05);
}

.product-cell__info {
  flex: 1;
  min-width: 0;
}

.product-cell__name {
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.25rem;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.product-cell__description {
  font-size: 0.75rem;
  color: #94a3b8;
  font-weight: 400;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.product-table-row__price {
  font-weight: 700;
  color: #059669;
  font-size: 1rem;
  text-align: right;
  letter-spacing: -0.5px;
  width: 120px;
}

.product-table-row__stock {
  text-align: center;
  color: #475569;
  font-weight: 500;
  width: 120px;
}

.product-table-row__deleted-at {
  font-size: 0.75rem;
  color: #94a3b8;
}

.product-table-row__actions {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
}

@media (max-width: 768px) {
  .product-table-row td.product-table-row__id {
    display: none;
  }

  .product-table-row td.product-table-row__product {
    display: block;
    padding: 0.25rem 0 0.75rem;
    border-bottom: 1px solid #e2e8f0;
    text-align: left;
  }

  .product-table-row td.product-table-row__product::before {
    display: none;
  }

  .product-cell {
    gap: 0.75rem;
  }

  .product-cell__image {
    width: 56px;
    height: 56px;
  }

  .product-cell__name {
    font-size: 0.95rem;
    white-space: normal;
    display: block;
  }

  .product-cell__description {
    -webkit-line-clamp: 2;
    white-space: normal;
  }

  .product-table-row td.product-table-row__actions {
    flex-wrap: wrap;
    justify-content: flex-end;
  }
}
</style>
