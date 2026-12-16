<template>
  <BaseModal
    :model-value="modelValue"
    title="Detalles del Pedido"
    size="lg"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <div v-if="loading" class="details-loading">Cargando detalles...</div>

    <div v-else-if="orderData" class="order-details">
      <!-- Resumen Rápido -->
      <div class="details-summary">
        <div class="summary-item">
          <span class="summary-label">
            <IconPackage size="16" class="summary-icon" />
            ID del Pedido:
          </span>
          <code class="summary-value">{{ orderData.id.slice(0, 8) }}</code>
        </div>
        <div class="summary-item">
          <span class="summary-label">
            <IconFlag size="16" class="summary-icon" />
            Estado:
          </span>
          <OrderStatusBadge :status="orderData.status" />
        </div>
        <div class="summary-item">
          <span class="summary-label">
            <IconClock size="16" class="summary-icon" />
            Fecha:
          </span>
          <span class="summary-value">{{ formattedDate }}</span>
        </div>
      </div>

      <!-- Tabla de Productos -->
      <div class="details-section">
        <h3 class="details-section-title">
          <IconShoppingCart size="18" class="section-icon" />
          Artículos del Pedido
        </h3>
        <div class="items-table-wrapper">
          <table class="items-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th class="text-center">Cantidad</th>
                <th class="text-right">Precio Unitario</th>
                <th class="text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in orderData.OrderItem" :key="index">
                <td data-label="Producto">
                  <span v-if="item.product" class="product-name">{{
                    item.product
                  }}</span>
                  <span v-else class="product-id"
                    >Producto #{{ item.productId }}</span
                  >
                </td>
                <td class="text-center" data-label="Cantidad">
                  {{ item.quantity }}
                </td>
                <td class="text-right" data-label="Precio unitario">
                  ${{ item.price.toFixed(2) }}
                </td>
                <td class="text-right font-bold" data-label="Subtotal">
                  ${{ (item.price * item.quantity).toFixed(2) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Información de Pago -->
      <div v-if="orderData.paid && orderData.PaidOrder" class="details-section">
        <h3 class="details-section-title">
          <IconCreditCard size="18" class="section-icon" />
          Información de Pago
        </h3>
        <div class="payment-info">
          <div class="payment-info__row">
            <span class="payment-info__label">Payment ID</span>
            <code class="payment-info__value">{{
              orderData.PaidOrder.paymentId
            }}</code>
          </div>
          <div class="payment-info__row">
            <span class="payment-info__label">Total Pagado</span>
            <span class="payment-info__value">
              {{
                formatCurrency(
                  orderData.PaidOrder.totalPaid,
                  orderData.PaidOrder.currency,
                )
              }}
            </span>
          </div>
          <div class="payment-info__row">
            <span class="payment-info__label">Estado</span>
            <span class="payment-info__badge">✅ Pagado</span>
          </div>
        </div>
      </div>

      <!-- Total -->
      <div class="details-total">
        <span class="total-label">Total:</span>
        <span class="total-amount"
          >${{ orderData.totalAmount.toFixed(2) }}</span
        >
      </div>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Order } from '@/types';
import {
  IconPackage,
  IconFlag,
  IconClock,
  IconShoppingCart,
  IconCreditCard,
} from '@tabler/icons-vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import OrderStatusBadge from './OrderStatusBadge.vue';

const props = defineProps<{
  modelValue: boolean;
  orderData: Order | null;
  loading?: boolean;
}>();

defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const formattedDate = computed(() => {
  if (!props.orderData) return '';
  return new Date(props.orderData.createdAt).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
});

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: currency,
  }).format(amount);
}
</script>

<style scoped>
.details-loading {
  padding: 2rem;
  text-align: center;
  color: #64748b;
}

.order-details {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.details-summary {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 8px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.summary-label {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #64748b;
  letter-spacing: 0.05em;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.summary-icon {
  color: #475569;
  flex-shrink: 0;
}

.summary-value {
  font-size: 0.875rem;
  color: #1a1a2e;
  font-weight: 500;
}

.summary-value code {
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 0.8125rem;
  background: #e2e8f0;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  color: #334155;
}

.details-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.details-section-title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #475569;
  letter-spacing: 0.05em;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.section-icon {
  color: #64748b;
  flex-shrink: 0;
}

.items-table-wrapper {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
}

.items-table {
  width: 100%;
  border-collapse: collapse;
}

.items-table thead {
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.items-table th {
  padding: 0.75rem 1rem;
  text-align: left;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #64748b;
  letter-spacing: 0.05em;
}

.items-table th.text-center {
  text-align: center;
}

.items-table th.text-right {
  text-align: right;
}

.items-table tbody tr {
  border-bottom: 1px solid #f1f5f9;
  transition: background 0.15s ease;
}

.items-table tbody tr:hover {
  background: #f8fafc;
}

.items-table tbody tr:last-child {
  border-bottom: none;
}

.items-table td {
  padding: 0.875rem 1rem;
  font-size: 0.875rem;
  color: #334155;
}

.items-table td.text-center {
  text-align: center;
}

.items-table td.text-right {
  text-align: right;
}

.items-table td.font-bold {
  font-weight: 600;
  color: #1a1a2e;
}

.product-name {
  color: #1a1a2e;
  font-weight: 500;
}

.product-id {
  color: #64748b;
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 0.8125rem;
}

.details-total {
  display: flex;
  justify-content: flex-end;
  align-items: baseline;
  gap: 1rem;
  padding-top: 1rem;
  border-top: 2px solid #e2e8f0;
}

.total-label {
  font-weight: 600;
  font-size: 0.875rem;
  text-transform: uppercase;
  color: #475569;
  letter-spacing: 0.05em;
}

.total-amount {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1a1a2e;
}

.payment-info {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.payment-info__row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.payment-info__label {
  font-size: 0.8125rem;
  font-weight: 500;
  color: #64748b;
}

.payment-info__value {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1a1a2e;
}

.payment-info__value code {
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 0.75rem;
  background: #e2e8f0;
  padding: 0.2rem 0.4rem;
  border-radius: 4px;
  color: #334155;
}

.payment-info__badge {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #15803d;
  background: #dcfce7;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
}

@media (max-width: 640px) {
  .order-details {
    gap: 1.25rem;
  }

  .details-summary {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }

  .items-table-wrapper {
    border: none;
    border-radius: 0;
    overflow: visible;
  }

  .items-table,
  .items-table tbody,
  .items-table tr,
  .items-table td {
    display: block;
    width: 100%;
  }

  .items-table thead {
    display: none;
  }

  .items-table tbody tr {
    padding: 0.5rem 0;
    border-bottom: 1px solid #f1f5f9;
  }

  .items-table tbody tr:last-child {
    border-bottom: none;
  }

  .items-table td {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.25rem 0;
    text-align: right !important;
  }

  .items-table td::before {
    content: attr(data-label);
    flex-shrink: 0;
    font-size: 0.6875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #64748b;
  }

  .payment-info__row {
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
  }

  .payment-info__value {
    word-break: break-all;
    text-align: right;
  }

  .details-total {
    justify-content: space-between;
  }
}
</style>
