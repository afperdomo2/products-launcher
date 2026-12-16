<template>
  <div class="payment-cancel">
    <div class="payment-cancel__card">
      <div class="payment-cancel__icon">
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
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      </div>
      <h1 class="payment-cancel__title">Pago cancelado</h1>
      <p class="payment-cancel__message">
        Cancelaste el proceso de pago con PayPal. Tu pedido sigue pendiente y
        puedes intentarlo de nuevo desde la sección de pedidos.
      </p>
      <button class="payment-cancel__btn" @click="goToOrders">
        Ver mis pedidos
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();

function goToOrders() {
  router.push({ name: 'Orders' });
}
</script>

<style scoped>
.payment-cancel {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8fafc;
  padding: 2rem;
}

.payment-cancel__card {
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

.payment-cancel__icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: #fff7ed;
  color: #ea580c;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.75rem;
}

.payment-cancel__title {
  font-size: 1.625rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 0.75rem;
  line-height: 1.3;
}

.payment-cancel__message {
  font-size: 0.9375rem;
  color: #64748b;
  line-height: 1.6;
  margin: 0 0 2rem;
}

.payment-cancel__btn {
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

.payment-cancel__btn:hover {
  background: #16213e;
}

@media (max-width: 540px) {
  .payment-cancel {
    padding: 1rem;
  }

  .payment-cancel__card {
    padding: 2rem 1.25rem;
  }

  .payment-cancel__title {
    font-size: 1.375rem;
  }
}
</style>
