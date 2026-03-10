<template>
  <span :class="['order-status-badge', `order-status-badge--${variant}`]">
    <slot>{{ statusLabel }}</slot>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { OrderStatus } from '@/types';

const props = defineProps<{
  status: OrderStatus;
  label?: string;
}>();

const variant = computed(() => {
  const map: Record<OrderStatus, string> = {
    PENDING: 'warning',
    PAID: 'success',
    DELIVERED: 'info',
    CANCELLED: 'danger',
  };
  return map[props.status] || 'default';
});

const statusLabel = computed(() => {
  const map: Record<OrderStatus, string> = {
    PENDING: 'Pendiente',
    PAID: 'Pagado',
    DELIVERED: 'Entregado',
    CANCELLED: 'Cancelado',
  };
  return props.label || map[props.status] || props.status;
});
</script>

<style scoped>
.order-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.625rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.order-status-badge--default {
  background: #f1f5f9;
  color: #475569;
}

.order-status-badge--success {
  background: #dcfce7;
  color: #166534;
}

.order-status-badge--warning {
  background: #fef3c7;
  color: #92400e;
}

.order-status-badge--danger {
  background: #fee2e2;
  color: #991b1b;
}

.order-status-badge--info {
  background: #dbeafe;
  color: #1e40af;
}
</style>
