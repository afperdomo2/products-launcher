<template>
  <div class="page">
    <PageHeader title="Usuarios" subtitle="Administra los usuarios del sistema">
      <template #actions>
        <div class="page-header__actions">
          <BaseButton variant="secondary" @click="refetch()">
            <template #icon>
              <IconRefresh />
            </template>
          </BaseButton>
          <BaseButton variant="primary" @click="createModal.open()">
            <template #icon>
              <IconPlus />
            </template>
            Nuevo Usuario
          </BaseButton>
        </div>
      </template>
    </PageHeader>

    <div v-if="isError" class="error-banner">
      {{ errorMessage }}
    </div>

    <BaseModal
      v-model="createModal.isOpen.value"
      title="Nuevo Usuario"
      size="md"
    >
      <UserForm
        :loading="isCreating"
        @submit="handleCreate"
        @cancel="createModal.close()"
      />
    </BaseModal>

    <BaseModal
      v-model="editModal.isOpen.value"
      title="Editar Usuario"
      size="md"
    >
      <UserForm
        :user="editModal.data.value"
        :loading="isUpdating"
        @submit="handleUpdate"
        @cancel="editModal.close()"
      />
    </BaseModal>

    <div v-if="isPending && !users.length" class="loading">
      Cargando usuarios...
    </div>

    <BaseTable
      v-else
      :columns="columns"
      :items="users as unknown as Record<string, unknown>[]"
    >
      <template #default="{ items }">
        <UserTableRow
          v-for="user in items"
          :key="(user as any).id"
          :user="user as any"
          :can-delete="(user as any).id !== currentUser?.id"
          @edit="editModal.openWith"
          @delete="handleDelete"
        />
      </template>
      <template #empty>No hay usuarios</template>
    </BaseTable>

    <BasePagination
      v-if="meta"
      :current-page="meta.page"
      :last-page="meta.totalPages"
      @prev="handlePrevPage"
      @next="handleNextPage"
      @page="handleChangePage"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import {
  useCreateUserMutation,
  useDeleteUserMutation,
  useUpdateUserMutation,
  useUsersQuery,
} from '@/queries/users';
import { authKeys, useMeQuery } from '@/queries/auth';
import { getApiErrorMessage } from '@/api/errors';
import { useModal } from '@/composables/useModal';
import { useToast } from '@/composables/useToast';
import type { User, UserFormPayload } from '@/types';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import BasePagination from '@/components/ui/BasePagination.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import PageHeader from '@/components/common/PageHeader.vue';
import UserTableRow from '@/components/users/UserTableRow.vue';
import UserForm from '@/components/users/UserForm.vue';
import { IconPlus, IconRefresh } from '@tabler/icons-vue';

const page = ref(1);
const toast = useToast();
const queryClient = useQueryClient();

const { data: currentUser } = useMeQuery();
const isAdmin = computed(() => currentUser.value?.role === 'ADMIN');
const { data, isPending, isError, error, refetch } = useUsersQuery(
  page,
  10,
  isAdmin,
);
const users = computed(() => data.value?.data ?? []);
const meta = computed(() => data.value?.meta ?? null);
const errorMessage = computed(() =>
  isError.value
    ? getApiErrorMessage(error.value, 'No se pudieron cargar los usuarios')
    : null,
);

const { mutate: createUser, isPending: isCreating } = useCreateUserMutation();
const { mutate: updateUser, isPending: isUpdating } = useUpdateUserMutation();
const { mutate: deleteUser } = useDeleteUserMutation();

const createModal = useModal<User>();
const editModal = useModal<User>();

const columns: {
  key: string;
  label: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
}[] = [
  { key: 'name', label: 'Nombre' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Rol', width: '130px', align: 'center' },
  { key: 'createdAt', label: 'Creado', width: '140px', align: 'center' },
  { key: 'actions', label: 'Acciones', width: '230px', align: 'center' },
];

function handleChangePage(newPage: number) {
  page.value = newPage;
}

function handlePrevPage() {
  if (page.value > 1) {
    page.value -= 1;
  }
}

function handleNextPage() {
  if (meta.value && page.value < meta.value.totalPages) {
    page.value += 1;
  }
}

function handleCreate(data: UserFormPayload) {
  if (!data.password) return;
  createUser(
    {
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role,
    },
    {
      onSuccess: () => {
        createModal.close();
        toast.success('Usuario creado exitosamente');
      },
    },
  );
}

function handleUpdate(data: UserFormPayload) {
  const editingUser = editModal.data.value;
  if (!editingUser) return;
  updateUser(
    {
      id: editingUser.id,
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
      },
    },
    {
      onSuccess: () => {
        editModal.close();
        toast.success('Usuario actualizado exitosamente');
        if (currentUser.value?.id === editingUser.id) {
          queryClient.invalidateQueries({ queryKey: authKeys.me });
        }
      },
    },
  );
}

function handleDelete(user: User) {
  if (currentUser.value?.id === user.id) {
    toast.error('No puedes eliminar tu propia cuenta');
    return;
  }
  if (
    confirm(
      `¿Estás seguro de eliminar a "${user.name}"? Esta acción no se puede deshacer.`,
    )
  ) {
    deleteUser(user.id, {
      onSuccess: () => {
        toast.success('Usuario eliminado exitosamente');
      },
    });
  }
}
</script>

<style scoped>
.page {
  padding: 2rem;
  max-width: 1100px;
  margin: 0 auto;
}

.page-header__actions {
  display: flex;
  gap: 0.5rem;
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
