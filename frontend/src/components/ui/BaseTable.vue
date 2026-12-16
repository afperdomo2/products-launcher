<template>
  <div class="base-table-wrapper">
    <table class="base-table">
      <thead class="base-table__head">
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
            class="base-table__th"
            :class="{
              'base-table__th--sortable': column.sortable,
              'base-table__th--center': column.align === 'center',
              'base-table__th--right': column.align === 'right',
            }"
            :style="{ width: column.width }"
            @click="column.sortable && handleSort(column.key)"
          >
            <div
              class="base-table__th-content"
              :class="{
                'base-table__th-content--center': column.align === 'center',
                'base-table__th-content--right': column.align === 'right',
              }"
            >
              {{ column.label }}
              <span
                v-if="column.sortable && sortKey === column.key"
                class="base-table__sort-icon"
              >
                {{ sortDirection === 'asc' ? '↑' : '↓' }}
              </span>
            </div>
          </th>
        </tr>
      </thead>
      <tbody class="base-table__body">
        <slot :items="items" />
      </tbody>
    </table>
    <div v-if="!items.length" class="base-table__empty">
      <slot name="empty"> No hay datos disponibles </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

export interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

defineProps<{
  columns: TableColumn[];
  items: Record<string, unknown>[];
}>();

const emit = defineEmits<{
  sort: [key: string, direction: 'asc' | 'desc'];
}>();

const sortKey = ref<string | null>(null);
const sortDirection = ref<'asc' | 'desc'>('asc');

function handleSort(key: string) {
  if (sortKey.value === key) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortKey.value = key;
    sortDirection.value = 'asc';
  }
  emit('sort', key, sortDirection.value);
}
</script>

<style scoped>
.base-table-wrapper {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.05),
    0 1px 2px rgba(0, 0, 0, 0.1);
}

.base-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.base-table__head {
  background: #f8fafc;
}

.base-table__th {
  padding: 0.875rem 1rem;
  text-align: left;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #475569;
  border-bottom: 1px solid #e2e8f0;
  user-select: none;
}

.base-table__th--center {
  text-align: center;
}

.base-table__th--right {
  text-align: right;
}

.base-table__th--sortable {
  cursor: pointer;
  transition: background 0.15s ease;
}

.base-table__th--sortable:hover {
  background: #f1f5f9;
}

.base-table__th-content {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.base-table__th-content--center {
  justify-content: center;
}

.base-table__th-content--right {
  justify-content: flex-end;
}

.base-table__sort-icon {
  color: #1a1a2e;
}

.base-table__body tr {
  transition: background 0.15s ease;
}

.base-table__body tr:hover {
  background: #f8fafc;
}

.base-table__body :deep(td) {
  padding: 0.875rem 1rem;
  font-size: 0.875rem;
  color: #334155;
  border-bottom: 1px solid #f1f5f9;
}

.base-table__body :deep(td.base-table__cell--align-center) {
  text-align: center;
}

.base-table__body :deep(td.base-table__cell--align-right) {
  text-align: right;
}

.base-table__empty {
  padding: 3rem 1rem;
  text-align: center;
  color: #94a3b8;
  font-size: 0.9375rem;
}

/* En móvil cada fila se convierte en una tarjeta con etiquetas. */
@media (max-width: 768px) {
  .base-table-wrapper {
    background: transparent;
    border-radius: 0;
    box-shadow: none;
    overflow: visible;
  }

  .base-table {
    display: block;
    table-layout: auto;
  }

  .base-table__head {
    display: none;
  }

  .base-table__body {
    display: block;
  }

  .base-table__body :deep(tr) {
    display: block;
    margin-bottom: 1rem;
    padding: 0.75rem 1rem;
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    box-shadow:
      0 2px 6px rgba(15, 23, 42, 0.06),
      0 1px 2px rgba(15, 23, 42, 0.08);
  }

  .base-table__body :deep(tr:last-child) {
    margin-bottom: 0;
  }

  .base-table__body :deep(td[data-label]) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: auto !important;
    max-width: none !important;
    padding: 0.5rem 0;
    border-bottom: 1px solid #f1f5f9;
    text-align: right;
  }

  .base-table__body :deep(td[data-label]:last-child) {
    border-bottom: none;
  }

  .base-table__body :deep(td[data-label])::before {
    content: attr(data-label);
    flex-shrink: 0;
    font-size: 0.6875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #64748b;
    text-align: left;
  }

  .base-table__body :deep(td[data-label='Acciones']) {
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .base-table__body :deep(td[data-label='Acciones'])::before {
    width: 100%;
  }

  .base-table__empty {
    background: #fff;
    border-radius: 12px;
  }
}
</style>
