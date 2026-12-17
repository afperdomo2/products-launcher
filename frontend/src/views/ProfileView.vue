<template>
  <div class="page">
    <PageHeader
      title="Mi perfil"
      subtitle="Consulta y actualiza tus datos personales"
    />

    <div v-if="errorMessage" class="error-banner">
      {{ errorMessage }}
    </div>

    <div v-if="isPending && !user" class="loading">Cargando perfil...</div>

    <div v-else-if="user" class="profile-grid">
      <section class="profile-card profile-card--avatar">
        <h2 class="profile-card__title">Foto de perfil</h2>
        <AvatarUploadForm
          :user="user"
          :processing-timed-out="avatarProcessingTimedOut"
        />
      </section>

      <section class="profile-card">
        <h2 class="profile-card__title">Datos personales</h2>
        <ProfileDataForm
          :user="user"
          :loading="savingProfile"
          @submit="handleUpdateProfile"
        />
        <dl class="profile-meta">
          <div class="profile-meta__row">
            <dt>Rol</dt>
            <dd>
              <BaseBadge :variant="user.role === 'ADMIN' ? 'info' : 'default'">
                {{ user.role === 'ADMIN' ? 'Administrador' : 'Cliente' }}
              </BaseBadge>
            </dd>
          </div>
          <div class="profile-meta__row">
            <dt>Miembro desde</dt>
            <dd>{{ formatDate(user.createdAt) }}</dd>
          </div>
        </dl>
      </section>

      <section class="profile-card">
        <h2 class="profile-card__title">Cambiar contraseña</h2>
        <ChangePasswordForm
          ref="passwordForm"
          :loading="savingPassword"
          @submit="handleChangePassword"
        />
      </section>
    </div>

    <div v-else class="loading">No se pudo cargar el perfil.</div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  useChangePasswordMutation,
  useMeQuery,
  useUpdateProfileMutation,
} from '@/queries/auth';
import { getApiErrorMessage } from '@/api/errors';
import { useToast } from '@/composables/useToast';
import type { ProfileFormData } from '@/validations/schemas';
import type { ChangePasswordDto } from '@/types';
import PageHeader from '@/components/common/PageHeader.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import AvatarUploadForm from '@/components/profile/AvatarUploadForm.vue';
import ProfileDataForm from '@/components/profile/ProfileDataForm.vue';
import ChangePasswordForm from '@/components/profile/ChangePasswordForm.vue';

const toast = useToast();
const passwordForm = ref<InstanceType<typeof ChangePasswordForm> | null>(null);

const {
  data: user,
  isPending,
  isError,
  error,
  avatarProcessingTimedOut,
} = useMeQuery();
const {
  mutateAsync: updateProfile,
  isPending: savingProfile,
  error: updateError,
} = useUpdateProfileMutation();
const { mutateAsync: changePassword, isPending: savingPassword } =
  useChangePasswordMutation();

const errorMessage = computed(() => {
  if (isError.value) {
    return getApiErrorMessage(error.value, 'Error al cargar el perfil');
  }
  if (updateError.value) {
    return getApiErrorMessage(
      updateError.value,
      'Error al actualizar el perfil',
    );
  }
  return null;
});

async function handleUpdateProfile(data: ProfileFormData) {
  try {
    await updateProfile({
      name: data.name,
      email: data.email,
    });
    toast.success('Perfil actualizado correctamente');
  } catch {
    // error derived from mutation
  }
}

async function handleChangePassword(data: ChangePasswordDto) {
  try {
    await changePassword(data);
    passwordForm.value?.reset();
    toast.success('Contraseña actualizada correctamente');
  } catch {
    // Error ya mostrado por el interceptor de axios
  }
}

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es');
}
</script>

<style scoped>
.page {
  padding: 2rem;
  max-width: 1100px;
  margin: 0 auto;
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

.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.5rem;
  align-items: start;
}

.profile-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.profile-card--avatar {
  grid-column: 1 / -1;
}

.profile-card__title {
  margin: 0 0 1rem;
  font-size: 1.125rem;
  font-weight: 700;
  color: #0f172a;
}

.profile-meta {
  margin: 1.25rem 0 0;
  padding-top: 1rem;
  border-top: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.profile-meta__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.profile-meta__row dt {
  font-size: 0.875rem;
  color: #64748b;
}

.profile-meta__row dd {
  margin: 0;
  font-size: 0.875rem;
  color: #334155;
  font-weight: 500;
}

@media (max-width: 768px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .page {
    padding: 1rem;
  }

  .profile-card {
    padding: 1.25rem;
  }
}
</style>
