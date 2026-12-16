<template>
  <form class="profile-form" @submit.prevent="onSubmit">
    <BaseInput
      :model-value="name"
      label="Nombre"
      placeholder="Ingresa tu nombre"
      autocomplete="name"
      required
      :error="nameTouched ? nameError : undefined"
      @update:model-value="onNameInput"
      @blur="nameTouched = true"
    />
    <BaseInput
      :model-value="email"
      type="email"
      label="Correo electrónico"
      placeholder="correo@ejemplo.com"
      autocomplete="email"
      required
      :error="emailTouched ? emailError : undefined"
      @update:model-value="onEmailInput"
      @blur="emailTouched = true"
    />
    <div class="profile-form__actions">
      <BaseButton type="submit" variant="primary" :disabled="loading">
        {{ loading ? 'Guardando...' : 'Guardar cambios' }}
      </BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useField, useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import { profileSchema } from '@/validations/schemas';
import type { ProfileFormData } from '@/validations/schemas';
import type { User } from '@/types';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';

const props = defineProps<{
  user: User;
  loading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: ProfileFormData];
}>();

const { errors, validate } = useForm({
  validationSchema: toTypedSchema(profileSchema),
  initialValues: {
    name: props.user.name,
    email: props.user.email,
  },
});

const { value: name } = useField<string>('name');
const { value: email } = useField<string>('email');

const nameTouched = ref(false);
const emailTouched = ref(false);

const nameError = computed(() => errors.value.name as string | undefined);
const emailError = computed(() => errors.value.email as string | undefined);

watch(
  () => props.user,
  (user) => {
    name.value = user.name;
    email.value = user.email;
    nameTouched.value = false;
    emailTouched.value = false;
  },
);

function onNameInput(value: string | number) {
  name.value = String(value);
}

function onEmailInput(value: string | number) {
  email.value = String(value);
}

async function onSubmit() {
  nameTouched.value = true;
  emailTouched.value = true;

  const result = await validate();

  if (!result.valid) return;

  emit('submit', {
    name: name.value.trim(),
    email: email.value.trim(),
  });
}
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
