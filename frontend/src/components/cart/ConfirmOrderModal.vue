<template>
  <BaseModal
    :model-value="isOpen"
    title="Confirmar Pedido"
    size="md"
    :close-on-backdrop="!loading"
    @update:model-value="handleModalClose"
  >
    <div class="confirm-order">
      <div class="confirm-order__items">
        <h3 class="confirm-order__subtitle">Resumen del pedido</h3>
        <div class="order-items-list">
          <div
            v-for="item in cartStore.items"
            :key="item.product.id"
            class="order-item"
          >
            <img
              :src="`https://picsum.photos/id/${item.product.id}/60/60`"
              :alt="item.product.name"
              class="order-item__image"
            />
            <div class="order-item__info">
              <p class="order-item__name">{{ item.product.name }}</p>
              <p class="order-item__qty">x{{ item.quantity }}</p>
            </div>
            <p class="order-item__subtotal">
              ${{ formatPrice(item.product.price * item.quantity) }}
            </p>
          </div>
        </div>
      </div>

      <div class="confirm-order__summary">
        <div class="summary-row">
          <span>Subtotal ({{ cartStore.totalItems }} productos)</span>
          <span>${{ formatPrice(cartStore.totalAmount) }}</span>
        </div>
        <div class="summary-row total">
          <span>Total</span>
          <span>${{ formatPrice(cartStore.totalAmount) }}</span>
        </div>
      </div>

      <div v-if="error" class="confirm-order__error">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <p>{{ error }}</p>
      </div>

      <div v-if="success" class="confirm-order__success">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
        <p>Pedido creado exitosamente. Redirigiendo...</p>
      </div>
    </div>

    <template #footer>
      <BaseButton
        variant="secondary"
        :disabled="loading || success"
        @click="handleCancel"
      >
        Cancelar
      </BaseButton>
      <BaseButton
        variant="primary"
        :disabled="loading || success"
        :loading="loading"
        @click="handleConfirm"
      >
        {{
          authStore.isAuthenticated()
            ? 'Confirmar Compra'
            : 'Iniciar sesión y confirmar'
        }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useCartStore } from '@/stores/cart';
import { useAuthStore } from '@/stores/auth';
import { useCreateOrderMutation } from '@/queries/orders';
import { getApiErrorMessage } from '@/api/errors';
import BaseModal from '@/components/ui/BaseModal.vue';
import BaseButton from '@/components/ui/BaseButton.vue';

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const router = useRouter();
const route = useRoute();
const cartStore = useCartStore();
const authStore = useAuthStore();

const {
  mutateAsync: createOrder,
  isPending: loading,
  isError,
  error: mutationError,
  reset,
} = useCreateOrderMutation();

const localError = ref<string | null>(null);
const error = computed(
  () =>
    localError.value ??
    (isError.value
      ? getApiErrorMessage(
          mutationError.value,
          'Error al crear el pedido. Intenta de nuevo.',
        )
      : null),
);
const success = ref(false);
const isOpen = ref(props.modelValue);

watch(
  () => props.modelValue,
  (value) => {
    isOpen.value = value;
    if (!value) {
      localError.value = null;
      success.value = false;
      reset();
    }
  },
);

function handleModalClose(value: boolean) {
  emit('update:modelValue', value);
}

function formatPrice(price: number): string {
  return price.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function handleCancel() {
  emit('update:modelValue', false);
}

async function handleConfirm() {
  if (!authStore.isAuthenticated()) {
    emit('update:modelValue', false);
    cartStore.closeCart();
    router.push({
      name: 'Login',
      query: { redirect: route.fullPath },
    });
    return;
  }

  localError.value = null;

  try {
    const items = cartStore.getOrderItems();
    await createOrder({ items });
    success.value = true;
    cartStore.clearCart();
    setTimeout(() => {
      emit('update:modelValue', false);
      router.push('/orders');
    }, 2000);
  } catch {
    // error derived from mutation
  }
}
</script>

<style scoped>
.confirm-order {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.confirm-order__subtitle {
  font-size: 0.9rem;
  font-weight: 600;
  color: #64748b;
  margin: 0 0 0.75rem;
}

.order-items-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-height: 200px;
  overflow-y: auto;
}

.order-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem;
  background: #f8fafc;
  border-radius: 8px;
}

.order-item__image {
  width: 48px;
  height: 48px;
  object-fit: cover;
  border-radius: 6px;
}

.order-item__info {
  flex: 1;
  min-width: 0;
}

.order-item__name {
  font-size: 0.875rem;
  font-weight: 500;
  color: #1e293b;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.order-item__qty {
  font-size: 0.75rem;
  color: #64748b;
  margin: 0;
}

.order-item__subtotal {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0;
}

.confirm-order__summary {
  padding: 1rem;
  background: #f8fafc;
  border-radius: 8px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.9rem;
  color: #64748b;
}

.summary-row:first-child {
  margin-bottom: 0.5rem;
}

.summary-row.total {
  font-size: 1.1rem;
  font-weight: 700;
  color: #1a1a2e;
  padding-top: 0.5rem;
  border-top: 1px solid #e2e8f0;
}

.confirm-order__error {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  color: #dc2626;
}

.confirm-order__error p {
  margin: 0;
  font-size: 0.875rem;
}

.confirm-order__success {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
  color: #16a34a;
}

.confirm-order__success p {
  margin: 0;
  font-size: 0.875rem;
}

@media (max-width: 480px) {
  .confirm-order {
    gap: 1.25rem;
  }

  .summary-row {
    gap: 1rem;
  }

  .summary-row span:last-child {
    text-align: right;
  }
}
</style>
