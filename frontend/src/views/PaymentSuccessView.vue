<template>
  <div class="payment-result">
    <!-- Processing state -->
    <div v-if="state === 'processing'" class="payment-result__card">
      <div class="payment-result__icon payment-result__icon--processing">
        <div class="spinner"></div>
      </div>
      <h1 class="payment-result__title">Procesando pago...</h1>
      <p class="payment-result__message">
        Estamos confirmando tu pago con PayPal. Por favor, espera un momento.
      </p>
    </div>

    <!-- Captured / success state -->
    <div v-else-if="state === 'captured'" class="payment-result__card">
      <div class="payment-result__icon payment-result__icon--success">
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <h1 class="payment-result__title">¡Pago autorizado!</h1>
      <p class="payment-result__message">
        Tu pago fue aprobado por PayPal y estamos procesando tu pedido.
        Recibirás una confirmación una vez que se complete.
      </p>

      <div v-if="captureResult" class="payment-result__details">
        <div class="payment-result__detail-row">
          <span class="payment-result__detail-label">Pagador</span>
          <span class="payment-result__detail-value">
            {{ captureResult.data.payer.name.given_name }}
            {{ captureResult.data.payer.name.surname }}
          </span>
        </div>
        <div class="payment-result__detail-row">
          <span class="payment-result__detail-label">Email</span>
          <span class="payment-result__detail-value">
            {{ captureResult.data.payer.email_address }}
          </span>
        </div>
        <div class="payment-result__detail-row">
          <span class="payment-result__detail-label">Estado</span>
          <span
            class="payment-result__detail-value payment-result__status-badge"
          >
            {{ captureResult.data.status }}
          </span>
        </div>
      </div>

      <button class="payment-result__btn" @click="goToOrders">
        Ver mis pedidos
      </button>
    </div>

    <!-- Error state -->
    <div v-else class="payment-result__card">
      <div class="payment-result__icon payment-result__icon--error">
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
          <circle cx="12" cy="12" r="10" />
        </svg>
      </div>
      <h1 class="payment-result__title">
        {{
          alreadyCaptured ? 'Pago ya procesado' : 'Error al procesar el pago'
        }}
      </h1>
      <p class="payment-result__message">
        <template v-if="alreadyCaptured">
          Este pago ya fue procesado anteriormente. Revisa tus pedidos para ver
          el estado actualizado.
        </template>
        <template v-else>
          {{
            errorMessage ||
            'Ocurrió un error al confirmar el pago. Por favor, revisa tus pedidos o intenta de nuevo.'
          }}
        </template>
      </p>
      <button class="payment-result__btn" @click="goToOrders">
        Ver mis pedidos
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';
import { useCapturePaymentMutation } from '@/queries/payments';
import { getApiErrorMessage } from '@/api/errors';

type State = 'processing' | 'captured' | 'error';

const route = useRoute();
const router = useRouter();

const token = computed(() => route.query.token as string | undefined);

const {
  mutate: capture,
  isPending,
  isSuccess,
  isError,
  data: captureResult,
  error,
} = useCapturePaymentMutation();

const state = computed<State>(() => {
  if (!token.value) return 'error';
  if (isPending.value) return 'processing';
  if (isSuccess.value) return 'captured';
  if (isError.value) return 'error';
  return 'processing';
});

const alreadyCaptured = computed(() => {
  if (!isError.value) return false;
  const status = axios.isAxiosError(error.value)
    ? error.value.response?.status
    : undefined;
  const message = getApiErrorMessage(error.value, '').toLowerCase();
  return (
    status === 422 ||
    message.includes('already') ||
    message.includes('captured')
  );
});

const errorMessage = computed(() => {
  if (!token.value) return 'No se recibió el token de pago de PayPal.';
  if (!isError.value) return '';
  return getApiErrorMessage(error.value, '');
});

onMounted(() => {
  if (token.value) {
    capture(token.value);
  }
});

function goToOrders() {
  router.push({ name: 'Orders' });
}
</script>

<style scoped>
.payment-result {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8fafc;
  padding: 2rem;
}

.payment-result__card {
  background: #fff;
  border-radius: 16px;
  box-shadow:
    0 4px 6px -1px rgb(0 0 0 / 0.07),
    0 2px 4px -2px rgb(0 0 0 / 0.05);
  padding: 3rem 2.5rem;
  max-width: 480px;
  width: 100%;
  text-align: center;
}

/* Icon container */
.payment-result__icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.75rem;
}

.payment-result__icon--processing {
  background: #eff6ff;
}

.payment-result__icon--success {
  background: #f0fdf4;
  color: #16a34a;
}

.payment-result__icon--error {
  background: #fff7ed;
  color: #ea580c;
}

/* Spinner */
.spinner {
  width: 36px;
  height: 36px;
  border: 3px solid #bfdbfe;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Text */
.payment-result__title {
  font-size: 1.625rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 0.75rem;
  line-height: 1.3;
}

.payment-result__message {
  font-size: 0.9375rem;
  color: #64748b;
  line-height: 1.6;
  margin: 0 0 2rem;
}

/* Details table */
.payment-result__details {
  background: #f8fafc;
  border-radius: 10px;
  padding: 1rem 1.25rem;
  margin-bottom: 2rem;
  text-align: left;
}

.payment-result__detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px solid #e2e8f0;
  gap: 1rem;
}

.payment-result__detail-row:last-child {
  border-bottom: none;
}

.payment-result__detail-label {
  font-size: 0.8125rem;
  color: #94a3b8;
  font-weight: 500;
  white-space: nowrap;
}

.payment-result__detail-value {
  font-size: 0.875rem;
  color: #1e293b;
  font-weight: 500;
  text-align: right;
  word-break: break-all;
}

.payment-result__status-badge {
  background: #dcfce7;
  color: #15803d;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.025em;
  word-break: normal;
}

/* Button */
.payment-result__btn {
  display: inline-block;
  background: #1a1a2e;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 0.75rem 2rem;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s;
}

.payment-result__btn:hover {
  background: #16213e;
}

@media (max-width: 540px) {
  .payment-result {
    padding: 1rem;
  }

  .payment-result__card {
    padding: 2rem 1.25rem;
  }

  .payment-result__title {
    font-size: 1.375rem;
  }

  .payment-result__detail-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .payment-result__detail-value {
    text-align: left;
    word-break: break-word;
  }
}
</style>
