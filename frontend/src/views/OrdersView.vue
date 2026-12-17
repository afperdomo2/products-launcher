<template>
  <div class="page">
    <PageHeader title="Pedidos" :subtitle="subtitle">
      <template #actions>
        <div class="page-header__actions">
          <BaseButton
            variant="secondary"
            @click="refetch()"
            :disabled="isFetching"
          >
            <template #icon>
              <IconRefresh :class="{ spin: isFetching }" />
            </template>
          </BaseButton>
        </div>
      </template>
    </PageHeader>

    <div v-if="isError" class="error-banner">
      {{ errorMessage }}
    </div>

    <div v-if="isPending && !orders.length" class="loading">
      Cargando pedidos...
    </div>

    <BaseTable
      v-else
      :columns="columns"
      :items="orders as unknown as Record<string, unknown>[]"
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
      v-if="meta"
      :current-page="meta.page"
      :last-page="meta.totalPages"
      @prev="pagination.prevPage()"
      @next="pagination.nextPage()"
      @page="pagination.changePage"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import PageHeader from '@/components/common/PageHeader.vue';
import OrderTableRow from '@/components/orders/OrderTableRow.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BasePagination from '@/components/ui/BasePagination.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { useFilters } from '@/composables/useFilters';
import { usePagination } from '@/composables/usePagination';
import { useOrdersQuery } from '@/queries/orders';
import { useMeQuery } from '@/queries/auth';
import { getApiErrorMessage } from '@/api/errors';
import type { OrderStatus } from '@/types';
import { IconRefresh } from '@tabler/icons-vue';

const pagination = usePagination(1, 10);

const { data: currentUser } = useMeQuery();
const subtitle = computed(() =>
  currentUser.value?.role === 'ADMIN'
    ? 'Gestiona los pedidos de tus clientes'
    : 'Consulta el estado de tus pedidos',
);

const { filters: filterState } = useFilters<{ status: string }>(
  { status: '' },
  () => {
    pagination.reset();
  },
);

const status = computed(() => (filterState.status as OrderStatus) || undefined);

const { data, isPending, isError, error, isFetching, refetch } = useOrdersQuery(
  pagination.page,
  10,
  status,
);
const orders = computed(() => data.value?.data ?? []);
const meta = computed(() => data.value?.meta ?? null);
const errorMessage = computed(() =>
  isError.value
    ? getApiErrorMessage(error.value, 'No se pudieron cargar los pedidos')
    : null,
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

watch(meta, (newMeta) => {
  if (newMeta) {
    pagination.setMeta({
      page: newMeta.page,
      totalRows: newMeta.totalRows,
      totalPages: newMeta.totalPages,
    });
  }
});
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
