<template>
  <tr class="order-table-row">
    <td class="order-table-row__id" data-label="Pedido" :title="order.id">
      {{ shortId }}
    </td>
    <td class="order-table-row__center" data-label="Estado">
      <OrderStatusBadge :status="order.status" />
    </td>
    <td
      class="order-table-row__right order-table-row__amount"
      data-label="Total"
    >
      ${{ order.totalAmount.toFixed(2) }}
    </td>
    <td
      class="order-table-row__center order-table-row__items"
      data-label="Artículos"
    >
      {{ order.totalItems }}
    </td>
    <td
      class="order-table-row__center order-table-row__date"
      data-label="Fecha"
    >
      {{ formattedDate }}
    </td>
    <td
      class="order-table-row__center order-table-row__actions"
      data-label="Acciones"
    >
      <BaseButton
        variant="secondary"
        size="sm"
        title="Ver detalles del pedido"
        @click="handleViewDetails"
      >
        <template #icon>
          <IconEye />
        </template>
        Detalles
      </BaseButton>
      <BaseButton
        v-if="isCustomer && order.status === 'PENDING' && !order.paid"
        variant="warning"
        size="sm"
        title="Realizar pago"
        @click="handleOpenPayment"
      >
        <template #icon>
          <IconCreditCard />
        </template>
        Pagar
      </BaseButton>
      <BaseButton
        v-if="isAdmin && order.status === 'PAID'"
        variant="primary"
        size="sm"
        title="Marcar como entregado"
        @click="handleDeliver"
      >
        <template #icon>
          <IconTruck />
        </template>
        Entregar
      </BaseButton>
      <BaseButton
        v-if="isAdmin && order.status === 'PENDING'"
        variant="danger"
        size="sm"
        title="Cancelar pedido"
        @click="handleCancel"
      >
        <template #icon>
          <IconX />
        </template>
      </BaseButton>
    </td>
  </tr>

  <OrderDetailsModal
    v-model="detailsModal.isOpen.value"
    :order-data="detailsModal.data.value"
    :loading="loadingDetails"
  />

  <PaymentModal
    v-if="isCustomer"
    v-model="paymentModal.isOpen.value"
    :order="order"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import type { Order } from '@/types';
import { ordersApi } from '@/api/orders';
import { getApiErrorMessage } from '@/api/errors';
import { orderKeys, useChangeOrderStatusMutation } from '@/queries/orders';
import { useMeQuery } from '@/queries/auth';
import { useModal } from '@/composables/useModal';
import { useToast } from '@/composables/useToast';
import { IconEye, IconCreditCard, IconTruck, IconX } from '@tabler/icons-vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import OrderStatusBadge from './OrderStatusBadge.vue';
import OrderDetailsModal from './OrderDetailsModal.vue';
import PaymentModal from './PaymentModal.vue';

const props = defineProps<{
  order: Order;
}>();

const detailsModal = useModal<Order>();
const paymentModal = useModal<Order>();
const loadingDetails = ref(false);
const { success, error } = useToast();
const queryClient = useQueryClient();
const { mutate: changeStatus } = useChangeOrderStatusMutation();
const { data: currentUser } = useMeQuery();
const isAdmin = computed(() => currentUser.value?.role === 'ADMIN');
const isCustomer = computed(() => currentUser.value?.role === 'CUSTOMER');

const shortId = computed(() => props.order.id.slice(0, 8));

const formattedDate = computed(() => {
  return new Date(props.order.createdAt).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
});

async function handleViewDetails() {
  loadingDetails.value = true;
  try {
    const fullOrder = await queryClient.fetchQuery({
      queryKey: orderKeys.detail(props.order.id),
      queryFn: () => ordersApi.get(props.order.id),
    });
    detailsModal.openWith(fullOrder);
  } catch (err) {
    error(getApiErrorMessage(err, 'Error al cargar los detalles del pedido'));
  } finally {
    loadingDetails.value = false;
  }
}

function handleOpenPayment() {
  if (!isCustomer.value) {
    error('Solo los clientes pueden realizar pagos');
    return;
  }
  paymentModal.openWith(props.order);
}

function handleDeliver() {
  if (!isAdmin.value) {
    error('Solo los administradores pueden gestionar pedidos');
    return;
  }
  const confirmDeliver = window.confirm(
    '¿Estás seguro de que deseas marcar este pedido como entregado?',
  );
  if (!confirmDeliver) return;

  changeStatus(
    { id: props.order.id, status: 'DELIVERED' },
    {
      onSuccess: () => {
        success('Pedido marcado como entregado');
      },
      onError: (err) => {
        error(
          getApiErrorMessage(err, 'Error al actualizar el estado del pedido'),
        );
      },
    },
  );
}

function handleCancel() {
  if (!isAdmin.value) {
    error('Solo los administradores pueden gestionar pedidos');
    return;
  }
  const confirmCancel = window.confirm(
    '¿Estás seguro de que deseas cancelar este pedido?',
  );
  if (!confirmCancel) return;

  changeStatus(
    { id: props.order.id, status: 'CANCELLED' },
    {
      onSuccess: () => {
        success('Pedido cancelado');
      },
      onError: (err) => {
        error(getApiErrorMessage(err, 'Error al cancelar el pedido'));
      },
    },
  );
}
</script>

<style scoped>
.order-table-row {
  transition: background 0.15s ease;
}

.order-table-row:hover {
  background: #f8fafc;
}

.order-table-row td {
  padding: 0.875rem 1rem;
  font-size: 0.875rem;
  color: #334155;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.order-table-row__id {
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 0.8125rem;
  color: #64748b;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
}

.order-table-row__center {
  text-align: center;
}

.order-table-row__right {
  text-align: right;
}

.order-table-row__amount {
  font-weight: 600;
  color: #1a1a2e;
}

.order-table-row__items {
  color: #475569;
}

.order-table-row__date {
  color: #64748b;
  font-size: 0.8125rem;
}

.order-table-row__actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
}

@media (max-width: 768px) {
  .order-table-row td.order-table-row__id {
    max-width: none;
  }

  .order-table-row td.order-table-row__actions {
    flex-wrap: wrap;
    justify-content: flex-end;
  }
}
</style>
