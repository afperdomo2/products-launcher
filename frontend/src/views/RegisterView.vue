<template>
  <div class="auth-page">
    <div class="auth-card">
      <h1>Crear cuenta</h1>
      <p v-if="error || authStore.error" class="error">
        {{ error || authStore.error }}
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
          <input v-model="password" type="password" required autocomplete="new-password" />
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
        <button type="submit" :disabled="authStore.loading">
          {{ authStore.loading ? 'Registrando...' : 'Registrarse' }}
        </button>
      </form>
      <p>¿Ya tienes una cuenta? <router-link to="/login">Iniciar sesión</router-link></p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const name = ref('');
const email = ref('');
const password = ref('');
const confirmPassword = ref('');
const error = ref<string | null>(null);
const authStore = useAuthStore();
const router = useRouter();

async function handleSubmit() {
  error.value = null;
  if (password.value !== confirmPassword.value) {
    error.value = 'Las contraseñas no coinciden';
    return;
  }
  try {
    await authStore.register(name.value, email.value, password.value);
    router.push('/products');
  } catch {
    // error handled in store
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
