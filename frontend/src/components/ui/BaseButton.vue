<template>
  <button
    :class="[
      'base-button',
      `base-button--${variant}`,
      { 'base-button--disabled': disabled },
    ]"
    :disabled="disabled"
    :type="type"
    @click="$emit('click', $event)"
  >
    <span v-if="$slots.icon" class="base-button__icon">
      <slot name="icon" />
    </span>
    <slot />
  </button>
</template>

<script setup lang="ts">
defineProps<{
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'warning';
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
}>();

defineEmits<{
  click: [event: MouseEvent];
}>();
</script>

<style scoped>
.base-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.base-button__icon {
  display: flex;
  align-items: center;
}

.base-button__icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.base-button--primary {
  background: #1a1a2e;
  color: #fff;
}

.base-button--primary:hover:not(:disabled) {
  background: #16213e;
}

.base-button--secondary {
  background: #e2e8f0;
  color: #1a1a2e;
}

.base-button--secondary:hover:not(:disabled) {
  background: #cbd5e1;
}

.base-button--danger {
  background: #e53e3e;
  color: #fff;
}

.base-button--danger:hover:not(:disabled) {
  background: #c53030;
}

.base-button--ghost {
  background: transparent;
  color: #1a1a2e;
}

.base-button--ghost:hover:not(:disabled) {
  background: #f1f5f9;
}

.base-button--warning {
  background: #f59e0b;
  color: #fff;
}

.base-button--warning:hover:not(:disabled) {
  background: #d97706;
}

.base-button--disabled,
.base-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 640px) {
  .base-button {
    min-height: 40px;
  }
}
</style>
