<template>
  <div class="page">
    <PageHeader
      title="Usuarios"
      subtitle="Administra los usuarios del sistema"
    >
      <template #actions>
        <div class="page-header__actions">
          <BaseButton variant="secondary" @click="loadUsers">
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

    <div v-if="usersStore.error" class="error-banner">
      {{ usersStore.error }}
    </div>

    <BaseModal
      v-model="createModal.isOpen.value"
      title="Nuevo Usuario"
      size="md"
    >
      <UserForm
        :loading="usersStore.loading"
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
        :loading="usersStore.loading"
        @submit="handleUpdate"
        @cancel="editModal.close()"
      />
    </BaseModal>

    <div
      v-if="usersStore.loading && !usersStore.users.length"
      class="loading"
    >
      Cargando usuarios...
    </div>

    <BaseTable
      v-else
      :columns="columns"
      :items="usersStore.users as Record<string, unknown>[]"
    >
      <template #default="{ items }">
        <UserTableRow
          v-for="user in items"
          :key="(user as any).id"
          :user="user as any"
          @edit="editModal.openWith"
          @delete="handleDelete"
        />
      </template>
      <template #empty>No hay usuarios</template>
    </BaseTable>

    <BasePagination
      v-if="usersStore.meta"
      :current-page="usersStore.meta.page"
      :last-page="usersStore.meta.totalPages"
      @prev="handlePrevPage"
      @next="handleNextPage"
      @page="handleChangePage"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useUsersAdminStore } from '@/stores/usersAdmin';
import { useAuthStore } from '@/stores/auth';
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

const usersStore = useUsersAdminStore();
const authStore = useAuthStore();
const toast = useToast();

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
  { key: 'createdAt', label: 'Creado', width: '140px', align: 'center' },
  { key: 'actions', label: 'Acciones', width: '230px', align: 'center' },
];

onMounted(() => {
  loadUsers();
});

function loadUsers() {
  const page = usersStore.meta?.page || 1;
  const limit = 10;
  usersStore.fetchAll(page, limit);
}

function handleChangePage(page: number) {
  usersStore.fetchAll(page, 10);
}

function handlePrevPage() {
  const currentPage = usersStore.meta?.page || 1;
  if (currentPage > 1) {
    usersStore.fetchAll(currentPage - 1, 10);
  }
}

function handleNextPage() {
  const currentPage = usersStore.meta?.page || 1;
  if (usersStore.meta && currentPage < usersStore.meta.totalPages) {
    usersStore.fetchAll(currentPage + 1, 10);
  }
}

async function handleCreate(data: UserFormPayload) {
  if (!data.password) return;
  try {
    await usersStore.create({
      name: data.name,
      email: data.email,
      password: data.password,
    });
    createModal.close();
    toast.success('Usuario creado exitosamente');
    loadUsers();
  } catch (error) {
    // Error ya manejado por el interceptor de axios
  }
}

async function handleUpdate(data: UserFormPayload) {
  const editingUser = editModal.data.value;
  if (!editingUser) return;
  try {
    await usersStore.update(editingUser.id, {
      name: data.name,
      email: data.email,
      ...(data.password ? { password: data.password } : {}),
    });
    editModal.close();
    toast.success('Usuario actualizado exitosamente');
    if (authStore.user?.id === editingUser.id) {
      await authStore.fetchMe();
    }
    loadUsers();
  } catch (error) {
    // Error ya manejado por el interceptor de axios
  }
}

function handleDelete(user: User) {
  if (
    confirm(
      `¿Estás seguro de eliminar a "${user.name}"? Esta acción no se puede deshacer.`,
    )
  ) {
    usersStore.remove(user.id).then(() => {
      toast.success('Usuario eliminado exitosamente');
      loadUsers();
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
