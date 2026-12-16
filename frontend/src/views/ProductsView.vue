<template>
  <div class="page">
    <PageHeader
      title="Productos"
      subtitle="Administra los productos de tu tienda"
    >
      <template #actions>
        <div class="page-header__actions">
          <BaseButton variant="secondary" @click="loadProducts">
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

    <div v-if="productsStore.error" class="error-banner">
      {{ productsStore.error }}
    </div>

    <BaseModal
      v-model="createModal.isOpen.value"
      title="Nuevo Producto"
      size="md"
    >
      <ProductForm
        :loading="productsStore.loading"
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
        :loading="productsStore.loading"
        @submit="handleUpdate"
        @cancel="editModal.close()"
      />
    </BaseModal>

    <div
      v-if="productsStore.loading && !productsStore.products.length"
      class="loading"
    >
      Cargando productos...
    </div>

    <BaseTable
      v-else
      :columns="columns"
      :items="productsStore.products as Record<string, unknown>[]"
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
      v-if="productsStore.meta"
      :current-page="productsStore.meta.page"
      :last-page="productsStore.meta.totalPages"
      @prev="handlePrevPage"
      @next="handleNextPage"
      @page="handleChangePage"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useProductsAdminStore } from '@/stores/productsAdmin';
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

const productsStore = useProductsAdminStore();
const toast = useToast();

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

onMounted(() => {
  loadProducts();
});

function loadProducts() {
  const page = productsStore.meta?.page || 1;
  const limit = 10;
  productsStore.fetchAll(page, limit);
}

function handleChangePage(page: number) {
  console.log('Navegando a página:', page);
  productsStore.fetchAll(page, 10);
}

function handlePrevPage() {
  const currentPage = productsStore.meta?.page || 1;
  if (currentPage > 1) {
    productsStore.fetchAll(currentPage - 1, 10);
  }
}

function handleNextPage() {
  const currentPage = productsStore.meta?.page || 1;
  if (productsStore.meta && currentPage < productsStore.meta.totalPages) {
    productsStore.fetchAll(currentPage + 1, 10);
  }
}

async function handleCreate(data: ProductFormData) {
  try {
    await productsStore.create(data);
    createModal.close();
    toast.success('Producto creado exitosamente');
    loadProducts();
  } catch (error) {
    // Error ya manejado por el interceptor de axios
  }
}

async function handleUpdate(data: ProductFormData) {
  if (!editModal.data.value) return;
  try {
    await productsStore.update(editModal.data.value.id, data);
    editModal.close();
    toast.success('Producto actualizado exitosamente');
    loadProducts();
  } catch (error) {
    // Error ya manejado por el interceptor de axios
  }
}

function handleToggleAvailable(product: Product, available: boolean) {
  productsStore.update(product.id, { available });
}

function handleDelete(product: Product) {
  if (
    confirm(
      `¿Estás seguro de eliminar "${product.name}"? Esta acción no se puede deshacer.`,
    )
  ) {
    productsStore.remove(product.id).then(() => {
      toast.success('Producto eliminado exitosamente');
      loadProducts();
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
