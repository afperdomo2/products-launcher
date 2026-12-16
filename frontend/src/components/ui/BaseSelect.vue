<template>
  <div class="base-select">
    <label v-if="label" :for="selectId" class="base-select__label">
      {{ label }}
      <span v-if="required" class="base-select__required">*</span>
    </label>
    <div class="base-select__wrapper">
      <select
        :id="selectId"
        :value="modelValue"
        :disabled="disabled"
        :required="required"
        class="base-select__field"
        :class="{ 'base-select__field--error': error }"
        @change="handleChange"
      >
        <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
        <option
          v-for="option in options"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>
      <svg
        class="base-select__icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
    <span v-if="error" class="base-select__error">{{ error }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

export interface SelectOption {
  value: string | number;
  label: string;
}

const props = defineProps<{
  modelValue: string | number;
  options: SelectOption[];
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  id?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string | number];
}>();

const selectId = computed(
  () => props.id || `select-${Math.random().toString(36).slice(2, 9)}`,
);

function handleChange(event: Event) {
  const target = event.target as HTMLSelectElement;
  emit('update:modelValue', target.value);
}
</script>

<style scoped>
.base-select {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.base-select__label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #334155;
}

.base-select__required {
  color: #e53e3e;
}

.base-select__wrapper {
  position: relative;
}

.base-select__field {
  width: 100%;
  padding: 0.625rem 2.5rem 0.625rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.9375rem;
  background: #fff;
  color: #334155;
  cursor: pointer;
  appearance: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.base-select__field:focus {
  outline: none;
  border-color: #1a1a2e;
  box-shadow: 0 0 0 3px rgba(26, 26, 46, 0.1);
}

.base-select__field--error {
  border-color: #e53e3e;
}

.base-select__field--error:focus {
  border-color: #e53e3e;
  box-shadow: 0 0 0 3px rgba(229, 62, 62, 0.1);
}

.base-select__field:disabled {
  background: #f1f5f9;
  cursor: not-allowed;
}

.base-select__icon {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #64748b;
  pointer-events: none;
}

.base-select__error {
  font-size: 0.75rem;
  color: #e53e3e;
}

@media (max-width: 768px) {
  .base-select__field {
    font-size: 1rem;
  }
}
</style>
