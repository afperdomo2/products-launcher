<template>
  <div class="base-input">
    <label v-if="label" :for="inputId" class="base-input__label">
      {{ label }}
      <span v-if="required" class="base-input__required">*</span>
    </label>
    <input
      :id="inputId"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      :autocomplete="autocomplete"
      :min="min"
      :max="max"
      :step="step"
      class="base-input__field"
      :class="{ 'base-input__field--error': error }"
      @input="handleInput"
      @blur="$emit('blur', $event)"
    />
    <span v-if="error" class="base-input__error">{{ error }}</span>
    <span v-else-if="hint" class="base-input__hint">{{ hint }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  modelValue: string | number;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  autocomplete?: string;
  error?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  id?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string | number];
  blur: [event: FocusEvent];
}>();

const inputId = computed(
  () => props.id || `input-${Math.random().toString(36).slice(2, 9)}`,
);

function handleInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const value = props.type === 'number' ? Number(target.value) : target.value;
  emit('update:modelValue', value);
}
</script>

<style scoped>
.base-input {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.base-input__label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #334155;
}

.base-input__required {
  color: #e53e3e;
}

.base-input__field {
  padding: 0.625rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.9375rem;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.base-input__field:focus {
  outline: none;
  border-color: #1a1a2e;
  box-shadow: 0 0 0 3px rgba(26, 26, 46, 0.1);
}

.base-input__field--error {
  border-color: #e53e3e;
}

.base-input__field--error:focus {
  border-color: #e53e3e;
  box-shadow: 0 0 0 3px rgba(229, 62, 62, 0.1);
}

.base-input__field:disabled {
  background: #f1f5f9;
  cursor: not-allowed;
}

.base-input__error {
  font-size: 0.75rem;
  color: #e53e3e;
}

.base-input__hint {
  font-size: 0.75rem;
  color: #64748b;
}

@media (max-width: 768px) {
  .base-input__field {
    font-size: 1rem;
  }
}
</style>
