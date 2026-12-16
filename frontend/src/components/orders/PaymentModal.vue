<template>
  <BaseModal
    :model-value="modelValue"
    title="Realizar Pago"
    size="sm"
    @update:model-value="handleClose"
  >
    <div class="payment-modal">
      <div class="payment-info">
        <IconPackage size="18" class="payment-icon" />
        <div>
          <p class="payment-label">Pedido:</p>
          <code class="payment-order-id">{{ order?.id.slice(0, 8) }}</code>
        </div>
      </div>

      <div class="payment-amount">
        <div class="amount-left">
          <IconCoins size="20" />
          <span class="amount-label">Monto a Pagar:</span>
        </div>
        <span class="amount-value">${{ order?.totalAmount.toFixed(2) }}</span>
      </div>

      <div v-if="paymentError" class="payment-alert payment-alert--error">
        <IconAlertCircle size="18" class="alert-icon" />
        <p>{{ paymentError }}</p>
      </div>

      <div v-else-if="redirecting" class="payment-alert payment-alert--info">
        <IconLoader size="18" class="alert-icon spin" />
        <p>Redirigiendo a PayPal...</p>
      </div>

      <div class="payment-actions">
        <BaseButton
          variant="secondary"
          :disabled="redirecting"
          @click="handleClose"
        >
          Cancelar
        </BaseButton>
        <BaseButton
          variant="primary"
          :loading="loading || redirecting"
          :disabled="redirecting"
          @click="handlePayWithPayPal"
        >
          <template #icon>
            <IconBrandPaypal />
          </template>
          Pagar con PayPal
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import type { Order, PaymentItem } from '@/types';
import {
  IconPackage,
  IconCoins,
  IconBrandPaypal,
  IconAlertCircle,
  IconLoader,
} from '@tabler/icons-vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { ordersApi } from '@/api/orders';
import { paymentsApi } from '@/api/payments';

const props = defineProps<{
  modelValue: boolean;
  order: Order | null;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const loading = ref(false);
const redirecting = ref(false);
const paymentError = ref<string | null>(null);

// Reset state whenever the modal opens/closes
watch(
  () => props.modelValue,
  (open) => {
    if (!open) {
      loading.value = false;
      redirecting.value = false;
      paymentError.value = null;
    }
  },
);

function handleClose() {
  if (redirecting.value) return;
  emit('update:modelValue', false);
}

async function handlePayWithPayPal() {
  if (!props.order) return;

  loading.value = true;
  paymentError.value = null;

  try {
    // 1. Fetch full order to get OrderItem details (name, price, quantity)
    const fullOrder = await ordersApi.get(props.order.id);

    const items: PaymentItem[] =
      fullOrder.OrderItem?.map((item) => ({
        name: item.product ?? `Producto #${item.productId}`,
        price: item.price,
        quantity: item.quantity,
      })) ?? [];

    if (items.length === 0) {
      paymentError.value =
        'No se encontraron artículos en el pedido. Intenta de nuevo.';
      return;
    }

    // 2. Create PayPal order via payments-ms
    const { url } = await paymentsApi.createOrder({
      orderId: fullOrder.id,
      currency: 'USD',
      items,
    });

    // 3. Redirect to PayPal
    loading.value = false;
    redirecting.value = true;
    window.location.href = url;
  } catch (error) {
    const axiosError = error as any;
    const msg = axiosError?.response?.data?.message;
    paymentError.value =
      typeof msg === 'string'
        ? msg
        : Array.isArray(msg)
          ? msg.join(', ')
          : 'Error al procesar el pago. Intenta de nuevo.';
  } finally {
    if (!redirecting.value) {
      loading.value = false;
    }
  }
}
</script>

<style scoped>
.payment-modal {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.payment-info {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 8px;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
}

.payment-icon {
  color: #475569;
  flex-shrink: 0;
  margin-top: 0.125rem;
}

.payment-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #475569;
  margin: 0 0 0.25rem 0;
}

.payment-order-id {
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 0.8125rem;
  background: #e2e8f0;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  color: #334155;
}

.payment-amount {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 0;
  border-bottom: 1px solid #e2e8f0;
}

.amount-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.amount-left :deep(svg) {
  color: #64748b;
}

.amount-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #475569;
}

.amount-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1a1a2e;
}

.payment-alert {
  padding: 0.75rem 1rem;
  border-radius: 6px;
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
}

.payment-alert--error {
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.payment-alert--error .alert-icon {
  color: #dc2626;
  flex-shrink: 0;
  margin-top: 0.125rem;
}

.payment-alert--error p {
  font-size: 0.875rem;
  color: #dc2626;
  margin: 0;
  line-height: 1.5;
}

.payment-alert--info {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
}

.payment-alert--info .alert-icon {
  color: #2563eb;
  flex-shrink: 0;
  margin-top: 0.125rem;
}

.payment-alert--info p {
  font-size: 0.875rem;
  color: #2563eb;
  margin: 0;
  line-height: 1.5;
}

.payment-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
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

@media (max-width: 480px) {
  .payment-modal {
    gap: 1.25rem;
  }

  .payment-amount {
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .amount-value {
    font-size: 1.25rem;
  }

  .payment-actions {
    flex-direction: column-reverse;
  }

  .payment-actions :deep(.base-button) {
    width: 100%;
  }
}
</style>
