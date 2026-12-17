<template>
  <tr class="user-table-row">
    <td class="user-table-row__name" data-label="Nombre">{{ user.name }}</td>
    <td class="user-table-row__email" data-label="Email">{{ user.email }}</td>
    <td
      class="user-table-row__role base-table__cell--align-center"
      data-label="Rol"
    >
      <BaseBadge :variant="user.role === 'ADMIN' ? 'info' : 'default'">
        {{ user.role === 'ADMIN' ? 'Administrador' : 'Cliente' }}
      </BaseBadge>
    </td>
    <td
      class="user-table-row__created base-table__cell--align-center"
      data-label="Creado"
    >
      {{ formatDate(user.createdAt) }}
    </td>
    <td
      class="user-table-row__actions base-table__cell--align-center"
      data-label="Acciones"
    >
      <BaseButton variant="secondary" size="sm" @click="$emit('edit', user)">
        <template #icon>
          <IconPencil />
        </template>
        Editar
      </BaseButton>
      <BaseButton
        variant="danger"
        size="sm"
        :disabled="!canDelete"
        :title="canDelete ? undefined : 'No puedes eliminar tu propia cuenta'"
        @click="$emit('delete', user)"
      >
        <template #icon>
          <IconTrash />
        </template>
        Eliminar
      </BaseButton>
    </td>
  </tr>
</template>

<script setup lang="ts">
import type { User } from '@/types';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { IconPencil, IconTrash } from '@tabler/icons-vue';

withDefaults(
  defineProps<{
    user: User;
    canDelete?: boolean;
  }>(),
  { canDelete: true },
);

defineEmits<{
  edit: [user: User];
  delete: [user: User];
}>();

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es');
}
</script>

<style scoped>
.user-table-row {
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

.user-table-row:hover {
  background: linear-gradient(90deg, #f8fafc 0%, #f1f5f9 100%);
  box-shadow: inset 0 1px 3px rgba(15, 23, 42, 0.05);
}

.user-table-row td {
  padding: 1rem;
  font-size: 0.875rem;
  color: #334155;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.user-table-row__name {
  font-weight: 600;
  color: #1e293b;
}

.user-table-row__email {
  color: #64748b;
  overflow-wrap: anywhere;
}

.user-table-row__role {
  width: 130px;
}

.user-table-row__name {
  overflow-wrap: anywhere;
}

.user-table-row__created {
  color: #64748b;
  width: 140px;
}

.user-table-row__actions {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
}

@media (max-width: 768px) {
  .user-table-row td.user-table-row__actions {
    flex-wrap: wrap;
    justify-content: flex-end;
  }
}
</style>
