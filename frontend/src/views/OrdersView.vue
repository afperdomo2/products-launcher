<template>
  <div class="page">
    <PageHeader title="Pedidos" subtitle="Gestiona los pedidos de tus clientes">
      <template #actions>
        <div class="page-header__actions">
          <BaseButton
            variant="secondary"
            @click="loadOrders"
            :disabled="ordersStore.loading"
          >
            <template #icon>
              <IconRefresh :class="{ spin: ordersStore.loading }" />
            </template>
          </BaseButton>
        </div>
      </template>
    </PageHeader>

    <div v-if="ordersStore.error" class="error-banner">
      {{ ordersStore.error }}
    </div>

    <div
      v-if="ordersStore.loading && !ordersStore.orders.length"
      class="loading"
    >
      Cargando pedidos...
    </div>

    <BaseTable
      v-else
      :columns="columns"
      :items="ordersStore.orders as Record<string, unknown>[]"
    >
      <template #default="{ items }">
        <OrderTableRow
          v-for="order in items"
          :key="(order as any).id"
          :order="order as any"
        />
      </template>
    </BaseTable>

    <BasePagination
      v-if="ordersStore.meta"
      :current-page="ordersStore.meta.page"
      :last-page="ordersStore.meta.totalPages"
      @prev="pagination.prevPage()"
      @next="pagination.nextPage()"
      @page="pagination.changePage"
    />
  </div>
</template>

<script setup lang="ts">
import PageHeader from '@/components/common/PageHeader.vue';
import OrderTableRow from '@/components/orders/OrderTableRow.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BasePagination from '@/components/ui/BasePagination.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { useFilters } from '@/composables/useFilters';
import { usePagination } from '@/composables/usePagination';
import { useOrdersStore } from '@/stores/orders';
import type { OrderStatus } from '@/types';
import { IconRefresh } from '@tabler/icons-vue';
import { onMounted, watch } from 'vue';

const ordersStore = useOrdersStore();

const pagination = usePagination(1, 10);

const { filters: filterState } = useFilters<{ status: string }>(
  { status: '' },
  (newFilters) => {
    pagination.reset();
    loadOrders();
  },
);

const statusOptions: { value: string; label: string }[] = [
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'PAID', label: 'Pagado' },
  { value: 'DELIVERED', label: 'Entregado' },
  { value: 'CANCELLED', label: 'Cancelado' },
];

const columns = [
  { key: 'id', label: 'ID', width: '100px', align: 'center' as const },
  { key: 'status', label: 'Estado', width: '120px', align: 'center' as const },
  { key: 'total', label: 'Total', width: '100px', align: 'right' as const },
  {
    key: 'items',
    label: 'Artículos',
    width: '100px',
    align: 'center' as const,
  },
  { key: 'created', label: 'Fecha', width: '120px', align: 'center' as const },
  {
    key: 'actions',
    label: 'Acciones',
    width: '280px',
    align: 'center' as const,
  },
];

onMounted(() => {
  loadOrders();
});

function loadOrders() {
  ordersStore.fetchAll(
    pagination.page.value,
    10,
    (filterState.status as OrderStatus) || undefined,
  );
}

watch(
  () => pagination.page.value,
  () => {
    loadOrders();
  },
);

watch(
  () => ordersStore.meta,
  (meta) => {
    if (meta) {
      pagination.setMeta({
        page: meta.page,
        totalRows: meta.totalRows,
        totalPages: meta.totalPages,
      });
    }
  },
);
</script>

<style scoped>
.page {
  padding: 2rem;
  max-width: 1100px;
  margin: 0 auto;
}

.page-header__actions {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.error-banner {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  margin-bottom: 1rem;
  font-size: 0.875rem;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #64748b;
  background: #fff;
  border-radius: 10px;
}

:deep(.spin) {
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

@media (max-width: 640px) {
  .page {
    padding: 1rem;
  }

  .page-header__actions {
    flex-wrap: wrap;
    width: 100%;
  }

  .page-header__actions > * {
    flex: 1 1 auto;
  }
}
</style>
