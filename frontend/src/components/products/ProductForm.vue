<template>
  <form class="product-form" @submit.prevent="onSubmit">
    <div class="form-group">
      <label class="form-label">
        Nombre
        <span class="form-required">*</span>
      </label>
      <input
        v-model="name"
        type="text"
        class="form-input"
        :class="{ 'form-input--error': nameTouched && nameError }"
        placeholder="Ingresa el nombre del producto"
        @blur="nameTouched = true"
      />
      <span v-if="nameTouched && nameError" class="form-error">
        {{ nameError }}
      </span>
    </div>

    <div class="form-group">
      <label class="form-label">
        Descripción
        <span class="form-required">*</span>
      </label>
      <textarea
        v-model="description"
        class="form-textarea"
        :class="{
          'form-textarea--error': descriptionTouched && descriptionError,
        }"
        placeholder="Ingresa la descripción del producto"
        rows="3"
        @blur="descriptionTouched = true"
      />
      <span v-if="descriptionTouched && descriptionError" class="form-error">
        {{ descriptionError }}
      </span>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label">
          Precio
          <span class="form-required">*</span>
        </label>
        <input
          v-model.number="price"
          type="number"
          class="form-input"
          :class="{ 'form-input--error': priceTouched && priceError }"
          placeholder="0.00"
          min="0"
          step="0.01"
          @blur="priceTouched = true"
        />
        <span v-if="priceTouched && priceError" class="form-error">
          {{ priceError }}
        </span>
      </div>

      <div class="form-group">
        <label class="form-label">
          Stock
          <span class="form-required">*</span>
        </label>
        <input
          v-model.number="stock"
          type="number"
          class="form-input"
          :class="{ 'form-input--error': stockTouched && stockError }"
          placeholder="0"
          min="0"
          step="1"
          @blur="stockTouched = true"
        />
        <span v-if="stockTouched && stockError" class="form-error">
          {{ stockError }}
        </span>
      </div>
    </div>

    <div class="product-form__actions">
      <BaseButton type="button" variant="secondary" @click="$emit('cancel')">
        Cancelar
      </BaseButton>
      <BaseButton type="submit" variant="primary" :disabled="loading">
        {{ loading ? 'Guardando...' : product ? 'Actualizar' : 'Crear' }}
      </BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { useForm, useField } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import {
  productSchema,
  updateProductSchema,
  type ProductFormData,
} from '@/validations/schemas';
import type { Product } from '@/types';
import BaseButton from '@/components/ui/BaseButton.vue';

const props = defineProps<{
  product?: Product | null;
  loading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: ProductFormData];
  cancel: [];
}>();

const isEdit = !!props.product;

const { errors, validate } = useForm({
  validationSchema: isEdit
    ? toTypedSchema(updateProductSchema)
    : toTypedSchema(productSchema),
  initialValues: isEdit
    ? {
        name: props.product?.name || '',
        description: props.product?.description || '',
        price: props.product?.price || 0,
        stock: props.product?.stock || 0,
      }
    : {
        name: '',
        description: '',
        price: 0,
        stock: 0,
      },
});

const { value: name } = useField<string>('name');
const { value: description } = useField<string>('description');
const { value: price } = useField<number>('price');
const { value: stock } = useField<number>('stock');

const nameTouched = ref(false);
const descriptionTouched = ref(false);
const priceTouched = ref(false);
const stockTouched = ref(false);

const nameError = computed(() => errors.value.name as string | undefined);
const descriptionError = computed(
  () => errors.value.description as string | undefined,
);
const priceError = computed(() => errors.value.price as string | undefined);
const stockError = computed(() => errors.value.stock as string | undefined);

watch(
  () => props.product,
  (newProduct) => {
    if (newProduct) {
      name.value = newProduct.name;
      description.value = newProduct.description;
      price.value = newProduct.price;
      stock.value = newProduct.stock;
    } else {
      name.value = '';
      description.value = '';
      price.value = 0;
      stock.value = 0;
    }
    nameTouched.value = false;
    descriptionTouched.value = false;
    priceTouched.value = false;
    stockTouched.value = false;
  },
  { immediate: true },
);

async function onSubmit() {
  nameTouched.value = true;
  descriptionTouched.value = true;
  priceTouched.value = true;
  stockTouched.value = true;

  const result = await validate();

  if (result.valid) {
    emit('submit', {
      name: name.value,
      description: description.value,
      price: price.value,
      stock: stock.value,
    } as ProductFormData);
  }
}
</script>

<style scoped>
.product-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.form-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #334155;
}

.form-required {
  color: #e53e3e;
  margin-left: 2px;
}

.form-input,
.form-textarea {
  padding: 0.625rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.9375rem;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
  background: #fff;
  color: #334155;
  font-family: inherit;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #1a1a2e;
  box-shadow: 0 0 0 3px rgba(26, 26, 46, 0.1);
}

.form-input--error,
.form-textarea--error {
  border-color: #e53e3e;
}

.form-input--error:focus,
.form-textarea--error:focus {
  border-color: #e53e3e;
  box-shadow: 0 0 0 3px rgba(229, 62, 62, 0.1);
}

.form-textarea {
  resize: vertical;
  min-height: 80px;
}

.form-error {
  font-size: 0.75rem;
  color: #e53e3e;
}

.product-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

@media (max-width: 768px) {
  .form-input,
  .form-textarea {
    font-size: 1rem;
  }
}

@media (max-width: 480px) {
  .form-row {
    grid-template-columns: 1fr;
    gap: 1rem;
  }

  .product-form__actions {
    flex-direction: column-reverse;
  }

  .product-form__actions :deep(.base-button) {
    width: 100%;
  }
}
</style>
