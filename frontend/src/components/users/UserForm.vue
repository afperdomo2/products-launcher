<template>
  <form class="user-form" @submit.prevent="onSubmit">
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
        placeholder="Ingresa el nombre del usuario"
        autocomplete="name"
        @blur="nameTouched = true"
      />
      <span v-if="nameTouched && nameError" class="form-error">
        {{ nameError }}
      </span>
    </div>

    <div class="form-group">
      <label class="form-label">
        Correo electrónico
        <span class="form-required">*</span>
      </label>
      <input
        v-model="email"
        type="email"
        class="form-input"
        :class="{ 'form-input--error': emailTouched && emailError }"
        placeholder="correo@ejemplo.com"
        autocomplete="email"
        @blur="emailTouched = true"
      />
      <span v-if="emailTouched && emailError" class="form-error">
        {{ emailError }}
      </span>
    </div>

    <div v-if="!user" class="form-group">
      <label class="form-label">
        Contraseña
        <span class="form-required">*</span>
      </label>
      <input
        v-model="password"
        type="password"
        class="form-input"
        :class="{ 'form-input--error': passwordTouched && passwordError }"
        placeholder="Mínimo 8 caracteres"
        autocomplete="new-password"
        @blur="passwordTouched = true"
      />
      <span v-if="passwordTouched && passwordError" class="form-error">
        {{ passwordError }}
      </span>
    </div>

    <p v-else class="user-form__hint">
      La contraseña solo puede cambiarla el propio usuario desde
      <strong>Mi perfil</strong>.
    </p>

    <div class="user-form__actions">
      <BaseButton type="button" variant="secondary" @click="$emit('cancel')">
        Cancelar
      </BaseButton>
      <BaseButton type="submit" variant="primary" :disabled="loading">
        {{ loading ? 'Guardando...' : user ? 'Actualizar' : 'Crear' }}
      </BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { useForm, useField } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import { userSchema, updateUserSchema } from '@/validations/schemas';
import type { User, UserFormPayload } from '@/types';
import BaseButton from '@/components/ui/BaseButton.vue';

const props = defineProps<{
  user?: User | null;
  loading?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: UserFormPayload];
  cancel: [];
}>();

const isEdit = !!props.user;

const { errors, validate } = useForm({
  validationSchema: isEdit
    ? toTypedSchema(updateUserSchema)
    : toTypedSchema(userSchema),
  initialValues: isEdit
    ? {
        name: props.user?.name || '',
        email: props.user?.email || '',
        password: '',
      }
    : {
        name: '',
        email: '',
        password: '',
      },
});

const { value: name } = useField<string>('name');
const { value: email } = useField<string>('email');
const { value: password } = useField<string>('password');

const nameTouched = ref(false);
const emailTouched = ref(false);
const passwordTouched = ref(false);

const nameError = computed(() => errors.value.name as string | undefined);
const emailError = computed(() => errors.value.email as string | undefined);
const passwordError = computed(
  () => errors.value.password as string | undefined,
);

watch(
  () => props.user,
  (newUser) => {
    if (newUser) {
      name.value = newUser.name;
      email.value = newUser.email;
    } else {
      name.value = '';
      email.value = '';
    }
    password.value = '';
    nameTouched.value = false;
    emailTouched.value = false;
    passwordTouched.value = false;
  },
  { immediate: true },
);

async function onSubmit() {
  nameTouched.value = true;
  emailTouched.value = true;
  passwordTouched.value = true;

  const result = await validate();

  if (result.valid) {
    const data: UserFormPayload = {
      name: name.value,
      email: email.value,
    };
    if (!props.user && password.value) {
      data.password = password.value;
    }
    emit('submit', data);
  }
}
</script>

<style scoped>
.user-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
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

.form-input {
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

.form-input:focus {
  outline: none;
  border-color: #1a1a2e;
  box-shadow: 0 0 0 3px rgba(26, 26, 46, 0.1);
}

.form-input--error {
  border-color: #e53e3e;
}

.form-input--error:focus {
  border-color: #e53e3e;
  box-shadow: 0 0 0 3px rgba(229, 62, 62, 0.1);
}

.form-error {
  font-size: 0.75rem;
  color: #e53e3e;
}

.user-form__hint {
  margin: 0;
  padding: 0.625rem 0.75rem;
  background: #f1f5f9;
  border-radius: 6px;
  font-size: 0.8125rem;
  color: #64748b;
  line-height: 1.4;
}

.user-form__hint strong {
  color: #334155;
}

.user-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

@media (max-width: 768px) {
  .form-input {
    font-size: 1rem;
  }
}

@media (max-width: 480px) {
  .user-form__actions {
    flex-direction: column-reverse;
  }

  .user-form__actions :deep(.base-button) {
    width: 100%;
  }
}
</style>
