<template>
  <div class="avatar-upload">
    <input
      ref="fileInput"
      type="file"
      class="avatar-upload__input"
      accept="image/jpeg,image/png,image/webp"
      :disabled="isBusy"
      tabindex="-1"
      aria-hidden="true"
      @change="onFileChange"
    />
    <input
      ref="cameraInput"
      type="file"
      class="avatar-upload__input"
      accept="image/jpeg,image/png,image/webp"
      capture="user"
      :disabled="isBusy"
      tabindex="-1"
      aria-hidden="true"
      @change="onFileChange"
    />

    <div class="avatar-upload__avatar">
      <UserAvatar
        :name="user.name"
        :email="user.email"
        :avatar-url="displayAvatarUrl"
        size="xl"
      />
    </div>

    <div class="avatar-upload__content">
      <div class="avatar-upload__actions">
        <BaseButton
          variant="secondary"
          :disabled="isBusy"
          @click="openFilePicker"
        >
          <template #icon>
            <IconUpload size="18" />
          </template>
          {{ uploadButtonLabel }}
        </BaseButton>

        <BaseButton variant="secondary" :disabled="isBusy" @click="openCamera">
          <template #icon>
            <IconCamera size="18" />
          </template>
          Tomar foto
        </BaseButton>
      </div>

      <p class="avatar-upload__hint">JPG, PNG o WEBP · máx. 5 MB</p>

      <p v-if="statusText" class="avatar-upload__status" role="status">
        <span class="avatar-upload__pulse" aria-hidden="true"></span>
        {{ statusText }}
      </p>
      <p v-else-if="errorMessage" class="avatar-upload__error" role="alert">
        {{ errorMessage }}
      </p>
      <div
        v-else-if="processingStalled"
        class="avatar-upload__warning"
        role="status"
      >
        <p>
          La imagen se subió, pero el procesamiento no confirmó. Revisá que el
          túnel y el backend estén activos.
        </p>
        <p
          v-if="refreshErrorMessage"
          class="avatar-upload__warning-error"
          role="alert"
        >
          {{ refreshErrorMessage }}
        </p>
        <BaseButton
          variant="secondary"
          size="sm"
          :disabled="refreshingAvatar"
          @click="handleRefreshStatus"
        >
          {{ refreshingAvatar ? 'Actualizando...' : 'Actualizar estado' }}
        </BaseButton>
      </div>
    </div>

    <AvatarCameraModal
      v-model="cameraOpen"
      @capture="handleCameraCapture"
      @error="handleCameraError"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { IconCamera, IconUpload } from '@tabler/icons-vue';
import type { User } from '@/types';
import { getApiErrorMessage } from '@/api/errors';
import { useToast } from '@/composables/useToast';
import {
  useRefreshAvatarMutation,
  useUploadAvatarMutation,
} from '@/queries/avatars';
import BaseButton from '@/components/ui/BaseButton.vue';
import UserAvatar from '@/components/common/UserAvatar.vue';
import AvatarCameraModal from './AvatarCameraModal.vue';

const ALLOWED_TYPES: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
};
const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;

const props = withDefaults(
  defineProps<{
    user: User;
    processingTimedOut?: boolean;
  }>(),
  {
    processingTimedOut: false,
  },
);

const toast = useToast();
const fileInput = ref<HTMLInputElement | null>(null);
const cameraInput = ref<HTMLInputElement | null>(null);
const previewUrl = ref<string | null>(null);
const uploadPercent = ref<number | null>(null);
const localError = ref<string | null>(null);
const cameraOpen = ref(false);

const {
  mutateAsync: uploadAvatar,
  isPending,
  error,
  reset,
} = useUploadAvatarMutation();
const {
  mutateAsync: refreshAvatar,
  isPending: refreshingAvatar,
  error: refreshError,
} = useRefreshAvatarMutation();

const isProcessing = computed(() => props.user.avatarStatus === 'PROCESSING');
const processingStalled = computed(
  () => isProcessing.value && props.processingTimedOut,
);
const isBusy = computed(
  () => isPending.value || (isProcessing.value && !processingStalled.value),
);
const displayAvatarUrl = computed(
  () => previewUrl.value ?? props.user.avatarUrl ?? null,
);
const hasAvatar = computed(() =>
  Boolean(props.user.avatarUrl || previewUrl.value),
);

const uploadButtonLabel = computed(() => {
  if (isPending.value) return 'Subiendo...';
  if (isProcessing.value && !processingStalled.value) return 'Procesando...';
  return hasAvatar.value ? 'Cambiar foto' : 'Subir foto';
});

const statusText = computed(() => {
  if (isPending.value) {
    if (uploadPercent.value !== null && uploadPercent.value < 100) {
      return `Subiendo imagen... ${uploadPercent.value}%`;
    }
    return 'Guardando imagen...';
  }
  if (isProcessing.value && !processingStalled.value) {
    return 'Procesando imagen...';
  }
  return null;
});

const errorMessage = computed(() => {
  if (localError.value) return localError.value;
  if (error.value) {
    return getApiErrorMessage(
      error.value,
      'No se pudo actualizar la foto de perfil',
    );
  }
  return null;
});

const refreshErrorMessage = computed(() => {
  if (!refreshError.value) return null;
  return getApiErrorMessage(
    refreshError.value,
    'No se pudo actualizar el estado del avatar',
  );
});

watch(
  () => props.user.avatarUrl,
  (url) => {
    if (previewUrl.value && url && url !== previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value);
      previewUrl.value = null;
    }
  },
);

watch(
  () => props.user.avatarStatus,
  (status, previousStatus) => {
    if (previousStatus === 'PROCESSING' && status === 'READY') {
      toast.success('Foto de perfil actualizada');
    }
    if (status === 'READY' && previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value);
      previewUrl.value = null;
    }
  },
);

onBeforeUnmount(() => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
});

function validateFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const allowedExtensions = ALLOWED_TYPES[file.type];

  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    return 'Selecciona una imagen JPG, PNG o WEBP válida';
  }
  if (file.size <= 0) {
    return 'La imagen está vacía';
  }
  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return 'La imagen supera el tamaño máximo de 5 MB';
  }
  return null;
}

function openFilePicker() {
  if (isBusy.value) return;
  localError.value = null;
  reset();
  fileInput.value?.click();
}

function openCamera() {
  if (isBusy.value) return;
  localError.value = null;
  reset();

  // Si el navegador/contexto no soporta getUserMedia (p. ej. HTTP en móvil),
  // usar el selector nativo de cámara con capture="user".
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraInput.value?.click();
    return;
  }

  cameraOpen.value = true;
}

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  await processFile(file);
}

async function handleCameraCapture(file: File) {
  cameraOpen.value = false;
  await processFile(file);
}

async function handleRefreshStatus() {
  if (refreshingAvatar.value) return;
  try {
    await refreshAvatar();
  } catch {
    // El error se muestra dentro del aviso de procesamiento.
  }
}

function handleCameraError(message: string) {
  localError.value = message;
  toast.error(message);
}

async function processFile(file: File) {
  const validationError = validateFile(file);
  if (validationError) {
    localError.value = validationError;
    toast.error(validationError);
    return;
  }

  localError.value = null;
  reset();
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
  previewUrl.value = URL.createObjectURL(file);
  uploadPercent.value = 0;

  try {
    await uploadAvatar({
      file,
      onProgress: (percent) => {
        uploadPercent.value = percent;
      },
    });
  } catch {
    // El error de la mutación se muestra en el bloque de error y el
    // interceptor de axios ya muestra los toasts de 400/403/500.
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value);
      previewUrl.value = null;
    }
  } finally {
    uploadPercent.value = null;
  }
}
</script>

<style scoped>
.avatar-upload {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.avatar-upload__input {
  display: none;
}

.avatar-upload__avatar {
  flex-shrink: 0;
}

.avatar-upload__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  min-width: 0;
}

.avatar-upload__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.avatar-upload__hint {
  margin: 0;
  font-size: 0.8125rem;
  color: #64748b;
}

.avatar-upload__status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 0.875rem;
  color: #475569;
}

.avatar-upload__pulse {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f59e0b;
  animation: avatar-pulse 1.2s ease-in-out infinite;
}

@keyframes avatar-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}

.avatar-upload__error {
  margin: 0;
  font-size: 0.875rem;
  color: #dc2626;
  overflow-wrap: anywhere;
}

.avatar-upload__warning {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.75rem;
  border: 1px solid #fde68a;
  border-radius: 8px;
  background: #fffbeb;
  color: #92400e;
  font-size: 0.85rem;
}

.avatar-upload__warning p {
  margin: 0;
}

.avatar-upload__warning-error {
  color: #b91c1c;
  font-weight: 500;
}

@media (max-width: 640px) {
  .avatar-upload {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .avatar-upload__content {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .avatar-upload__actions {
    flex-direction: column;
    width: 100%;
  }

  .avatar-upload__actions :deep(.base-button) {
    width: 100%;
  }
}
</style>
