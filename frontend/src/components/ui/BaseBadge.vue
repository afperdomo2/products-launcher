<template>
  <span :class="['base-badge', `base-badge--${variant}`]">
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup lang="ts">
defineProps<{
  label?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}>();
</script>

<style scoped>
.base-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.625rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}

.base-badge--default {
  background: #f1f5f9;
  color: #475569;
}

.base-badge--success {
  background: #dcfce7;
  color: #166534;
}

.base-badge--warning {
  background: #fef3c7;
  color: #92400e;
}

.base-badge--danger {
  background: #fee2e2;
  color: #991b1b;
}

.base-badge--info {
  background: #dbeafe;
  color: #1e40af;
}
</style>
