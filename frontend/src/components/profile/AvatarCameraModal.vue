<template>
  <BaseModal
    :model-value="modelValue"
    title="Tomar foto de perfil"
    size="md"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="avatar-camera">
      <div v-if="cameraState === 'error'" class="avatar-camera__error">
        <p>{{ errorText }}</p>
        <BaseButton variant="secondary" @click="startCamera">
          <template #icon>
            <IconRefresh size="18" />
          </template>
          Reintentar
        </BaseButton>
      </div>

      <div v-else class="avatar-camera__stage">
        <video
          ref="videoRef"
          class="avatar-camera__video"
          :class="{ 'avatar-camera__video--hidden': cameraState !== 'ready' }"
          autoplay
          playsinline
          muted
          aria-label="Vista previa de la cámara"
          @loadeddata="videoReady = true"
        ></video>
        <p v-if="cameraState === 'requesting'" class="avatar-camera__loading">
          Activando cámara...
        </p>
      </div>

      <p class="avatar-camera__hint">
        Centrá tu rostro y tocá “Tomar foto”. La imagen se recorta en formato
        cuadrado.
      </p>
    </div>

    <template #footer>
      <BaseButton variant="secondary" @click="close"> Cancelar </BaseButton>
      <BaseButton
        variant="primary"
        :disabled="cameraState !== 'ready' || !videoReady"
        @click="capturePhoto"
      >
        <template #icon>
          <IconCamera size="18" />
        </template>
        Tomar foto
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { IconCamera, IconRefresh } from '@tabler/icons-vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import BaseButton from '@/components/ui/BaseButton.vue';

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  capture: [file: File];
  error: [message: string];
}>();

const videoRef = ref<HTMLVideoElement | null>(null);
const cameraState = ref<'idle' | 'requesting' | 'ready' | 'error'>('idle');
const errorText = ref('');
const videoReady = ref(false);

let stream: MediaStream | null = null;
let requestId = 0;

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      void startCamera();
    } else {
      stopCamera();
    }
  },
);

onBeforeUnmount(() => {
  stopCamera();
});

async function startCamera() {
  stopCamera();
  const currentRequest = ++requestId;
  videoReady.value = false;
  errorText.value = '';

  if (!navigator.mediaDevices?.getUserMedia) {
    cameraState.value = 'error';
    errorText.value =
      'La cámara no está disponible en este navegador o contexto (requiere HTTPS o localhost).';
    return;
  }

  cameraState.value = 'requesting';

  try {
    const mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'user' },
        width: { ideal: 1280 },
        height: { ideal: 1280 },
      },
    });

    if (currentRequest !== requestId || !props.modelValue) {
      mediaStream.getTracks().forEach((track) => track.stop());
      return;
    }

    stream = mediaStream;
    cameraState.value = 'ready';
    await nextTick();

    const video = videoRef.value;
    if (video) {
      video.srcObject = mediaStream;
      await video.play().catch(() => undefined);
    }
  } catch (error: any) {
    if (currentRequest !== requestId) return;
    cameraState.value = 'error';
    errorText.value = getCameraErrorMessage(error);
  }
}

function stopCamera() {
  requestId++;
  if (videoRef.value) {
    videoRef.value.srcObject = null;
  }
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }
  videoReady.value = false;
  cameraState.value = 'idle';
}

function close() {
  emit('update:modelValue', false);
  stopCamera();
}

function capturePhoto() {
  const video = videoRef.value;
  if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  if (!context) {
    emit('error', 'No se pudo capturar la foto');
    return;
  }

  const sourceSize = Math.min(video.videoWidth, video.videoHeight);
  const sourceX = (video.videoWidth - sourceSize) / 2;
  const sourceY = (video.videoHeight - sourceSize) / 2;

  // La vista previa se muestra espejada (cámara frontal); capturamos igual
  // para que la foto coincida con lo que ve el usuario.
  context.translate(size, 0);
  context.scale(-1, 1);
  context.drawImage(
    video,
    sourceX,
    sourceY,
    sourceSize,
    sourceSize,
    0,
    0,
    size,
    size,
  );

  canvas.toBlob(
    (blob) => {
      if (!blob) {
        emit('error', 'No se pudo capturar la foto');
        return;
      }

      const file = new File([blob], `foto-camara-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
      emit('capture', file);
      close();
    },
    'image/jpeg',
    0.9,
  );
}

function getCameraErrorMessage(error: any): string {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'No se pudo acceder a la cámara. Revisá los permisos del navegador.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No se encontró ninguna cámara disponible en este dispositivo.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'La cámara está siendo usada por otra aplicación.';
    case 'OverconstrainedError':
      return 'La cámara no soporta la configuración solicitada.';
    default:
      return 'No se pudo iniciar la cámara. Intentá de nuevo.';
  }
}
</script>

<style scoped>
.avatar-camera {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.avatar-camera__stage {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  border-radius: 12px;
  background: #0f172a;
}

.avatar-camera__video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1);
}

.avatar-camera__video--hidden {
  opacity: 0;
}

.avatar-camera__loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 1rem;
  color: #e2e8f0;
  font-size: 0.9375rem;
  text-align: center;
}

.avatar-camera__error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid #fecaca;
  border-radius: 10px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 0.9rem;
}

.avatar-camera__error p {
  margin: 0;
}

.avatar-camera__hint {
  margin: 0;
  font-size: 0.8125rem;
  color: #64748b;
}

@media (max-width: 480px) {
  .avatar-camera__stage {
    max-height: 55dvh;
  }
}
</style>
