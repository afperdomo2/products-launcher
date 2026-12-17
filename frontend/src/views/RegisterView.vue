<template>
  <div class="auth-page">
    <div class="auth-card">
      <h1>Crear cuenta</h1>
      <p v-if="validationError || apiError" class="error">
        {{ validationError || apiError }}
      </p>
      <form @submit.prevent="handleSubmit">
        <label>
          Nombre
          <input v-model="name" type="text" required autocomplete="name" />
        </label>
        <label>
          Correo electrónico
          <input v-model="email" type="email" required autocomplete="email" />
        </label>
        <label>
          Contraseña
          <input
            v-model="password"
            type="password"
            required
            autocomplete="new-password"
          />
        </label>
        <label>
          Confirmar contraseña
          <input
            v-model="confirmPassword"
            type="password"
            required
            autocomplete="new-password"
          />
        </label>
        <button type="submit" :disabled="isPending">
          {{ isPending ? 'Registrando...' : 'Registrarse' }}
        </button>
      </form>
      <p>
        ¿Ya tienes una cuenta?
        <router-link
          :to="{
            name: 'Login',
            query: redirectQuery ? { redirect: redirectQuery } : {},
          }"
        >
          Iniciar sesión
        </router-link>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRegisterMutation } from '@/queries/auth';
import { safeRedirect } from '@/router/redirect';
import { getApiErrorMessage } from '@/api/errors';

const name = ref('');
const email = ref('');
const password = ref('');
const confirmPassword = ref('');
const validationError = ref<string | null>(null);
const route = useRoute();
const router = useRouter();
const redirectQuery = computed(() =>
  typeof route.query.redirect === 'string' ? route.query.redirect : undefined,
);

const { mutateAsync: register, isPending, error } = useRegisterMutation();
const apiError = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Error al registrarse') : null,
);

async function handleSubmit() {
  validationError.value = null;
  if (password.value !== confirmPassword.value) {
    validationError.value = 'Las contraseñas no coinciden';
    return;
  }
  try {
    await register({
      name: name.value,
      email: email.value,
      password: password.value,
    });
    router.push(safeRedirect(route.query.redirect));
  } catch {
    // error derived from mutation
  }
}
</script>

<style scoped>
.auth-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  min-height: 100dvh;
  background: #f5f5f5;
  padding: 1rem;
  padding-bottom: max(1rem, env(safe-area-inset-bottom));
}
.auth-card {
  background: #fff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 380px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
h1 {
  font-size: 1.5rem;
  text-align: center;
}
form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.875rem;
  font-weight: 500;
}
input {
  padding: 0.5rem;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 1rem;
}
button[type='submit'] {
  background: #2b6cb0;
  color: #fff;
  border: none;
  padding: 0.6rem;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
}
button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.error {
  color: #e53e3e;
  font-size: 0.875rem;
  text-align: center;
}
p {
  text-align: center;
  font-size: 0.875rem;
}

@media (max-width: 480px) {
  .auth-page {
    padding: 0.75rem;
  }

  .auth-card {
    padding: 1.75rem 1.25rem;
  }
}
</style>
