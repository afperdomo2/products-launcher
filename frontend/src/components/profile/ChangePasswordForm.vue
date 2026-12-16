<template>
  <form class="profile-form" @submit.prevent="onSubmit">
    <BaseInput
      :model-value="currentPassword"
      type="password"
      label="Contraseña actual"
      placeholder="Ingresa tu contraseña actual"
      autocomplete="current-password"
      required
      :error="currentTouched ? currentError : undefined"
      @update:model-value="onCurrentInput"
      @blur="currentTouched = true"
    />
    <BaseInput
      :model-value="newPassword"
      type="password"
      label="Nueva contraseña"
      placeholder="Mínimo 8 caracteres"
      autocomplete="new-password"
      required
      :error="newTouched ? newError : undefined"
      @update:model-value="onNewInput"
      @blur="newTouched = true"
    />
    <BaseInput
      :model-value="confirmPassword"
      type="password"
      label="Confirmar nueva contraseña"
      placeholder="Repite la nueva contraseña"
      autocomplete="new-password"
      required
      :error="confirmTouched ? confirmError : undefined"
      @update:model-value="onConfirmInput"
      @blur="confirmTouched = true"
    />
    <div class="profile-form__actions">
      <BaseButton type="submit" variant="primary" :disabled="loading">
        {{ loading ? 'Cambiando...' : 'Cambiar contraseña' }}
      </BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useField, useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import { changePasswordSchema } from '@/validations/schemas';
import type { ChangePasswordDto } from '@/types';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';

defineProps<{
  loading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: ChangePasswordDto];
}>();

const { errors, validate, resetForm } = useForm({
  validationSchema: toTypedSchema(changePasswordSchema),
  initialValues: {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  },
});

const { value: currentPassword } = useField<string>('currentPassword');
const { value: newPassword } = useField<string>('newPassword');
const { value: confirmPassword } = useField<string>('confirmPassword');

const currentTouched = ref(false);
const newTouched = ref(false);
const confirmTouched = ref(false);

const currentError = computed(
  () => errors.value.currentPassword as string | undefined,
);
const newError = computed(() => errors.value.newPassword as string | undefined);
const confirmError = computed(
  () => errors.value.confirmPassword as string | undefined,
);

function onCurrentInput(value: string | number) {
  currentPassword.value = String(value);
}

function onNewInput(value: string | number) {
  newPassword.value = String(value);
}

function onConfirmInput(value: string | number) {
  confirmPassword.value = String(value);
}

async function onSubmit() {
  currentTouched.value = true;
  newTouched.value = true;
  confirmTouched.value = true;

  const result = await validate();

  if (!result.valid) return;

  emit('submit', {
    currentPassword: currentPassword.value,
    newPassword: newPassword.value,
  });
}

function reset() {
  resetForm();
  currentTouched.value = false;
  newTouched.value = false;
  confirmTouched.value = false;
}

defineExpose({ reset });
</script>

<style scoped>
.profile-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.profile-form__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 0.25rem;
}

@media (max-width: 480px) {
  .profile-form__actions {
    flex-direction: column-reverse;
  }

  .profile-form__actions :deep(.base-button) {
    width: 100%;
  }
}
</style>
