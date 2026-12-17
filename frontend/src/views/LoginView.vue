<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-card__header">
        <h1>Iniciar Sesión</h1>
        <p>Ingresa tus credenciales para acceder</p>
      </div>

      <div v-if="errorMessage" class="auth-card__error">
        {{ errorMessage }}
      </div>

      <form class="auth-card__form" @submit.prevent="handleSubmit">
        <BaseInput
          v-model="email"
          type="email"
          label="Correo electrónico"
          placeholder="tu@email.com"
          required
        />
        <BaseInput
          v-model="password"
          type="password"
          label="Contraseña"
          placeholder="••••••••"
          required
        />
        <BaseButton
          type="submit"
          variant="primary"
          :disabled="isPending"
          class="auth-card__submit"
        >
          {{ isPending ? 'Ingresando...' : 'Iniciar Sesión' }}
        </BaseButton>
      </form>

      <p class="auth-card__footer">
        ¿No tienes cuenta?
        <router-link
          :to="{
            name: 'Register',
            query: redirectQuery ? { redirect: redirectQuery } : {},
          }"
        >
          Regístrate
        </router-link>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLoginMutation } from '@/queries/auth';
import { safeRedirect } from '@/router/redirect';
import { getApiErrorMessage } from '@/api/errors';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseButton from '@/components/ui/BaseButton.vue';

const email = ref('');
const password = ref('');
const route = useRoute();
const router = useRouter();
const redirectQuery = computed(() =>
  typeof route.query.redirect === 'string' ? route.query.redirect : undefined,
);

const { mutateAsync: login, isPending, error } = useLoginMutation();
const errorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Login failed') : null,
);

async function handleSubmit() {
  try {
    await login({ email: email.value, password: password.value });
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
  background: #f8fafc;
  padding: 1rem;
  padding-bottom: max(1rem, env(safe-area-inset-bottom));
}

.auth-card {
  background: #fff;
  padding: 2.5rem;
  border-radius: 16px;
  box-shadow:
    0 4px 6px -1px rgba(0, 0, 0, 0.05),
    0 2px 4px -1px rgba(0, 0, 0, 0.03);
  width: 100%;
  max-width: 400px;
}

.auth-card__header {
  text-align: center;
  margin-bottom: 2rem;
}

.auth-card__header h1 {
  font-size: 1.75rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 0.5rem;
}

.auth-card__header p {
  font-size: 0.9375rem;
  color: #64748b;
  margin: 0;
}

.auth-card__error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  font-size: 0.875rem;
  margin-bottom: 1.5rem;
}

.auth-card__form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.auth-card__submit {
  width: 100%;
  justify-content: center;
  padding: 0.75rem;
  margin-top: 0.5rem;
}

.auth-card__footer {
  text-align: center;
  font-size: 0.875rem;
  color: #64748b;
  margin-top: 1.5rem;
}

.auth-card__footer a {
  color: #1a1a2e;
  font-weight: 600;
  text-decoration: none;
}

.auth-card__footer a:hover {
  text-decoration: underline;
}

@media (max-width: 480px) {
  .auth-page {
    padding: 0.75rem;
  }

  .auth-card {
    padding: 1.75rem 1.25rem;
  }

  .auth-card__header {
    margin-bottom: 1.5rem;
  }

  .auth-card__header h1 {
    font-size: 1.5rem;
  }
}
</style>
