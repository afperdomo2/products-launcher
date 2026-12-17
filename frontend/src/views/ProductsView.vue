<template>
  <div class="page">
    <PageHeader
      title="Productos"
      subtitle="Administra los productos de tu tienda"
    >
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
            Nuevo Producto
          </BaseButton>
        </div>
      </template>
    </PageHeader>

    <div v-if="isError" class="error-banner">
      {{ errorMessage }}
    </div>

    <BaseModal
      v-model="createModal.isOpen.value"
      title="Nuevo Producto"
      size="md"
    >
      <ProductForm
        :loading="isCreating"
        @submit="handleCreate"
        @cancel="createModal.close()"
      />
    </BaseModal>

    <BaseModal
      v-model="editModal.isOpen.value"
      title="Editar Producto"
      size="md"
    >
      <ProductForm
        :product="editModal.data.value"
        :loading="isUpdating"
        @submit="handleUpdate"
        @cancel="editModal.close()"
      />
    </BaseModal>

    <div v-if="isPending && !products.length" class="loading">
      Cargando productos...
    </div>

    <BaseTable
      v-else
      :columns="columns"
      :items="products as unknown as Record<string, unknown>[]"
    >
      <template #default="{ items }">
        <ProductTableRow
          v-for="product in items"
          :key="(product as any).id"
          :product="product as any"
          @edit="editModal.openWith"
          @toggle-available="handleToggleAvailable"
          @delete="handleDelete"
        />
      </template>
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
import {
  useAdminProductsQuery,
  useCreateProductMutation,
  useDeleteProductMutation,
  useUpdateProductMutation,
} from '@/queries/products';
import { getApiErrorMessage } from '@/api/errors';
import { useMeQuery } from '@/queries/auth';
import { useModal } from '@/composables/useModal';
import { useToast } from '@/composables/useToast';
import type { Product } from '@/types';
import type { ProductFormData } from '@/validations/schemas';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import BasePagination from '@/components/ui/BasePagination.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import PageHeader from '@/components/common/PageHeader.vue';
import ProductTableRow from '@/components/products/ProductTableRow.vue';
import ProductForm from '@/components/products/ProductForm.vue';
import { IconPlus, IconRefresh } from '@tabler/icons-vue';

const page = ref(1);
const toast = useToast();

const { data: currentUser } = useMeQuery();
const isAdmin = computed(() => currentUser.value?.role === 'ADMIN');
const { data, isPending, isError, error, refetch } = useAdminProductsQuery(
  page,
  10,
  isAdmin,
);
const products = computed(() => data.value?.data ?? []);
const meta = computed(() => data.value?.meta ?? null);
const errorMessage = computed(() =>
  isError.value
    ? getApiErrorMessage(error.value, 'No se pudieron cargar los productos')
    : null,
);

const { mutate: createProduct, isPending: isCreating } =
  useCreateProductMutation();
const { mutate: updateProduct, isPending: isUpdating } =
  useUpdateProductMutation();
const { mutate: toggleProduct } = useUpdateProductMutation();
const { mutate: deleteProduct } = useDeleteProductMutation();

const createModal = useModal<Product>();
const editModal = useModal<Product>();

const columns: {
  key: string;
  label: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
}[] = [
  { key: 'id', label: 'ID', width: '110px', align: 'center' },
  { key: 'name', label: 'Producto' },
  { key: 'price', label: 'Precio', width: '100px', align: 'right' },
  { key: 'stock', label: 'Stock', width: '100px', align: 'center' },
  { key: 'available', label: 'Disponible', width: '100px', align: 'center' },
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

function handleCreate(data: ProductFormData) {
  createProduct(data, {
    onSuccess: () => {
      createModal.close();
      toast.success('Producto creado exitosamente');
    },
  });
}

function handleUpdate(data: ProductFormData) {
  if (!editModal.data.value) return;
  updateProduct(
    { id: editModal.data.value.id, data },
    {
      onSuccess: () => {
        editModal.close();
        toast.success('Producto actualizado exitosamente');
      },
    },
  );
}

function handleToggleAvailable(product: Product, available: boolean) {
  toggleProduct({ id: product.id, data: { available } });
}

function handleDelete(product: Product) {
  if (
    confirm(
      `¿Estás seguro de eliminar "${product.name}"? Esta acción no se puede deshacer.`,
    )
  ) {
    deleteProduct(product.id, {
      onSuccess: () => {
        toast.success('Producto eliminado exitosamente');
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
