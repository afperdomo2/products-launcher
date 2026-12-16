<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="modelValue"
        class="base-modal__backdrop"
        @click.self="handleBackdropClick"
      >
        <div
          class="base-modal"
          :class="`base-modal--${size}`"
          role="dialog"
          aria-modal="true"
        >
          <div class="base-modal__header">
            <h2 class="base-modal__title">{{ title }}</h2>
            <button
              class="base-modal__close"
              @click="close"
              aria-label="Cerrar"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div class="base-modal__body">
            <slot />
          </div>
          <div v-if="$slots.footer" class="base-modal__footer">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean;
  title: string;
  size?: 'sm' | 'md' | 'lg';
  closeOnBackdrop?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  close: [];
}>();

function close() {
  emit('update:modelValue', false);
  emit('close');
}

function handleBackdropClick() {
  if (props.closeOnBackdrop !== false) {
    close();
  }
}
</script>

<style scoped>
.base-modal__backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 1000;
}

.base-modal {
  background: #fff;
  border-radius: 12px;
  box-shadow:
    0 20px 25px -5px rgba(0, 0, 0, 0.1),
    0 8px 10px -6px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.base-modal--sm {
  max-width: 400px;
}

.base-modal--md {
  max-width: 500px;
}

.base-modal--lg {
  max-width: 700px;
}

.base-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.base-modal__title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #0f172a;
  margin: 0;
}

.base-modal__close {
  background: none;
  border: none;
  padding: 0.375rem;
  cursor: pointer;
  color: #64748b;
  border-radius: 6px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.base-modal__close:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.base-modal__body {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
}

.base-modal__footer {
  padding: 1rem 1.5rem;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-active .base-modal,
.modal-leave-active .base-modal {
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .base-modal,
.modal-leave-to .base-modal {
  transform: scale(0.95) translateY(-10px);
  opacity: 0;
}

@media (max-width: 640px) {
  .base-modal__backdrop {
    align-items: flex-end;
    padding: 0.5rem;
    padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
  }

  .base-modal {
    max-height: calc(100dvh - 1rem);
    border-radius: 14px;
  }

  .base-modal__header {
    padding: 1rem;
  }

  .base-modal__title {
    font-size: 1rem;
  }

  .base-modal__body {
    padding: 1rem;
  }

  .base-modal__footer {
    flex-wrap: wrap;
    padding: 0.875rem 1rem;
  }

  .base-modal__footer :deep(.base-button) {
    flex: 1 1 140px;
  }

  .modal-enter-from .base-modal,
  .modal-leave-to .base-modal {
    transform: translateY(24px);
  }
}
</style>
